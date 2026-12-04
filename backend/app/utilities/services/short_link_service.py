"""Nghiệp vụ liên kết rút gọn."""

import hashlib
from typing import Any
from urllib.parse import urlsplit
from uuid import uuid4

from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.db import transaction
from django.utils import timezone

from app.core.constants.error_codes import ErrorCode
from app.core.constants.module_code import ModuleCode
from app.core.exceptions.conflict_error import ConflictError
from app.core.exceptions.not_found_error import NotFoundError
from app.core.exceptions.validation_error import ValidationError
from app.core.services.core_crud_service import CoreCrudService
from app.core.utils.slug import normalize_slug
from app.core.utils.url import validate_public_url
from app.utilities.constants.public_cache import (
    PUBLIC_CACHE_NAMESPACE,
    PUBLIC_CACHE_TTL_SECONDS,
    PUBLIC_MISSING_TTL_SECONDS,
)
from app.utilities.exceptions.short_link_expired_error import ShortLinkExpiredError
from app.utilities.exceptions.short_link_password_error import ShortLinkPasswordError
from app.utilities.models.short_link import ShortLink
from app.utilities.permissions.short_link_permission import ShortLinkPermission
from app.utilities.repositories.short_link_repository import ShortLinkRepository

# Giá trị giữ chỗ cho `password_hash` của link dựng từ cache (không phải mã băm, không dùng để kiểm mật khẩu).
LOCKED_MARKER = "!cached-locked"
_ACCESS_PREFIX = f"{ModuleCode.UTILITIES}:short_link"
_CLICK_DEBOUNCE_SECONDS = 3
_VISITOR_WINDOW_SECONDS = 24 * 3600


class ShortLinkService(CoreCrudService[ShortLink, ShortLinkRepository]):
    """Tạo, sửa, xóa và giải quyết liên kết công khai."""

    repository_class = ShortLinkRepository
    owner_field = "owner"
    owner_quota_setting = "SHORT_LINK_MAX_PER_OWNER"
    manage_all_permission = ShortLinkPermission.MANAGE_ALL.code
    public_cache_namespace = PUBLIC_CACHE_NAMESPACE

    def personal_stats(self, actor: Any) -> dict[str, Any]:
        """Đọc thống kê Portal trong phạm vi cá nhân, kể cả actor có manage_all.

        Args:
            actor: Người đã được điểm vào kiểm quyền đọc link.

        Returns:
            Tổng link/click và nhóm link nhiều lượt truy cập của chính actor.
        """
        return self.repository.owner_statistics(actor.pk)

    @transaction.atomic
    def create(self, actor: Any, data: dict[str, Any]) -> ShortLink:
        """Chuẩn hóa slug/URL và ghi link trong transaction.

        Args:
            actor: Người tạo; base service cố định owner và kiểm quota.
            data: Đầu vào đã validate, có URL đích và tùy chọn slug/mật khẩu/hết hạn.

        Returns:
            Link mới, mật khẩu chỉ được lưu dạng băm.

        Raises:
            ValidationError: URL hoặc thời điểm hết hạn không hợp lệ.
            ConflictError: Slug đã được dùng hoặc quota không cho phép tạo thêm.
        """
        fields = dict(data)
        fields["slug"] = (
            normalize_slug(fields["slug"], preserve_case=True) if fields.get("slug") else str(uuid4())
        )
        fields["destination_url"] = self._validate_destination(fields["destination_url"])
        self._validate_expiration(fields.get("expires_at"))
        password = fields.pop("password", "")
        fields["password_hash"] = make_password(password) if password else ""
        try:
            return super().create(actor, fields)
        except ConflictError as exc:
            if exc.code != ErrorCode.CONFLICT:
                raise
            raise ConflictError("Slug đã được sử dụng.", details={"slug": ["Slug đã tồn tại."]}) from exc

    def suggest_available_slugs(self, candidates: list[str], *, limit: int = 3) -> list[str]:
        """Đề xuất slug còn trống, giữ hoa/thường và loại trùng không phân biệt hoa/thường.

        Args:
            candidates: Các chuỗi ứng viên chưa tin cậy, chuỗi không hợp lệ được bỏ qua.
            limit: Số kết quả tối đa; số âm được coi là 0.

        Returns:
            Slug hợp lệ chưa xuất hiện trong DB, tối đa một truy vấn kiểm tồn tại.
        """
        normalized: list[str] = []
        for raw in candidates:
            try:
                slug = normalize_slug(str(raw or ""), preserve_case=True)
            except ValidationError:
                continue
            if slug and slug.lower() not in {item.lower() for item in normalized}:
                normalized.append(slug)
        taken = self.repository.existing_slugs_ci(normalized)
        return [slug for slug in normalized if slug.lower() not in taken][: max(0, limit)]

    @transaction.atomic
    def update(self, actor: Any, pk: Any, data: dict[str, Any]) -> ShortLink:
        """Chuẩn hóa dữ liệu rồi sửa link trong phạm vi quyền của actor.

        Args:
            actor: Người được phép sửa theo owner/manage_all.
            pk: ID link sống cần cập nhật.
            data: Dữ liệu sửa đã validate; mật khẩu rỗng bỏ bảo vệ, không truyền giữ nguyên.

        Returns:
            Link sau cập nhật; base service đồng bộ version cache công khai.

        Raises:
            ValidationError: URL hoặc thời điểm hết hạn không hợp lệ.
            NotFoundError: Không thấy link trong phạm vi được phép sửa.
            ConflictError: Slug mới đã tồn tại.
        """
        fields = dict(data)
        if "slug" in fields:
            fields["slug"] = normalize_slug(fields["slug"], preserve_case=True)
        if "destination_url" in fields:
            fields["destination_url"] = self._validate_destination(fields["destination_url"])
        if "expires_at" in fields:
            self._validate_expiration(fields["expires_at"])
        if "password" in fields:
            password = fields.pop("password")
            fields["password_hash"] = make_password(password) if password else ""
        try:
            return super().update(actor, pk, fields)
        except ConflictError as exc:
            if exc.code != ErrorCode.CONFLICT:
                raise
            raise ConflictError("Slug đã được sử dụng.", details={"slug": ["Slug đã tồn tại."]}) from exc

    def get_public_link(self, slug: str) -> ShortLink:
        """Lấy link công khai còn hiệu lực; bản tắt/xóa trả 404, hết hạn trả 410.

        Có Redis thì đọc cache trước (lượt khách không chạm DB). Bản lấy từ cache là `ShortLink` **chưa lưu**
        chỉ mang các trường công khai; link có mật khẩu chỉ mang cờ "có mật khẩu", không có mã băm và URL
        đích — `unlock` luôn đọc DB.

        Args:
            slug: Slug người xem truy cập.

        Returns:
            Link còn hiệu lực.

        Raises:
            NotFoundError: Slug sai, link không tồn tại, đã xóa hoặc tắt.
            ShortLinkExpiredError: Link đã hết hạn khi đọc cache hoặc DB.
            ValidationError: URL đích lưu trong DB không còn hợp lệ.
        """
        try:
            normalized = normalize_slug(slug, preserve_case=True)
        except ValidationError as exc:
            raise NotFoundError() from exc
        key = self._public_cache_key(normalized.lower())
        cached = self.cache_service.get_json(key) if key else None
        if isinstance(cached, dict):
            return self._from_public_cache(cached)
        try:
            link = self._load_public_link(normalized)
        except NotFoundError:
            if key:
                self.cache_service.set_json(key, {"missing": True}, PUBLIC_MISSING_TTL_SECONDS)
            raise
        if key:
            self._store_public_cache(key, link)
        return link

    def _load_public_link(self, normalized: str) -> ShortLink:
        """Đọc và kiểm link công khai từ DB khi cache không có dữ liệu dùng được.

        Args:
            normalized: Slug đã chuẩn hóa, đối chiếu DB không phân biệt hoa/thường.

        Returns:
            Link hoạt động và chưa hết hạn, có URL đích hợp lệ.

        Raises:
            NotFoundError: Link không tồn tại, đã xóa hoặc tắt.
            ShortLinkExpiredError: Link đã hết hạn.
            ValidationError: URL đích không còn hợp lệ theo cấu hình hệ thống.
        """
        link = self.repository.find_by_slug(normalized)
        if link is None or link.status != ShortLink.Status.ACTIVE:
            raise NotFoundError()
        if link.expires_at is not None and link.expires_at <= timezone.now():
            raise ShortLinkExpiredError()
        self._validate_destination(link.destination_url)
        return link

    def unlock(self, slug: str, password: str) -> str:
        """Kiểm mật khẩu và chỉ sau đó mới tiết lộ URL đích.

        Args:
            slug: Slug người xem truy cập.
            password: Mật khẩu do người xem nhập.

        Returns:
            URL đích hợp lệ.

        Raises:
            NotFoundError: Slug sai hoặc link không thể truy cập công khai.
            ShortLinkExpiredError: Link đã hết hạn.
            ShortLinkPasswordError: Mật khẩu nhập không khớp.
            ValidationError: URL đích không hợp lệ.
        """
        try:
            normalized = normalize_slug(slug, preserve_case=True)
        except ValidationError as exc:
            raise NotFoundError() from exc
        link = self._load_public_link(normalized)
        if link.password_hash and not check_password(password, link.password_hash):
            raise ShortLinkPasswordError()
        return self._validate_destination(link.destination_url)

    def find_by_ids(self, ids: Any) -> dict[str, ShortLink]:
        """Link còn tồn tại theo id (một query), dùng cho nút link rút gọn trong module khác.

        Args:
            ids: Id link.

        Returns:
            `{id dạng chuỗi: link}`.
        """
        return {str(item.pk): item for item in self.repository.filter(pk__in=list(ids))}

    def is_resolvable(self, link: ShortLink) -> bool:
        """Link đang hoạt động và chưa hết hạn.

        Args:
            link: Link.

        Returns:
            True nếu `/s/{slug}` sẽ mở trang trung gian.
        """
        return link.status == ShortLink.Status.ACTIVE and (
            link.expires_at is None or link.expires_at > timezone.now()
        )

    def _public_cache_key(self, normalized: str) -> str | None:
        """Tạo khóa công khai theo version namespace để đồng bộ vô hiệu hóa cache.

        Args:
            normalized: Slug đã chuẩn hóa về chữ thường để dùng chung cache cho biến thể hoa/thường.

        Returns:
            Khóa có version, hoặc None khi Redis không có version khả dụng.
        """
        version = self.cache_service.namespace_version(PUBLIC_CACHE_NAMESPACE)
        return None if version is None else f"{PUBLIC_CACHE_NAMESPACE}:{version}:short_link:{normalized}"

    def _store_public_cache(self, key: str, link: ShortLink) -> None:
        """Lưu dữ liệu công khai của link, không chứa mã băm hoặc đích của link có mật khẩu.

        Args:
            key: Khóa namespace/version của link đã được xác định.
            link: Link sống đã kiểm trạng thái, hạn và URL đích.

        TTL được kẹp theo thời điểm hết hạn; nhánh đọc vẫn kiểm timestamp chính xác.
        """
        ttl = PUBLIC_CACHE_TTL_SECONDS
        if link.expires_at is not None:
            ttl = min(ttl, max(1, int((link.expires_at - timezone.now()).total_seconds())))
        has_password = bool(link.password_hash)
        self.cache_service.set_json(
            key,
            {
                "id": str(link.pk) if link.pk else None,
                "name": link.name,
                "description": link.description,
                "destination_url": None if has_password else link.destination_url,
                "has_password": has_password,
                "auto_redirect_seconds": link.auto_redirect_seconds,
                "expires_at": link.expires_at.timestamp() if link.expires_at else None,
            },
            ttl,
        )

    @staticmethod
    def _from_public_cache(data: dict[str, Any]) -> ShortLink:
        """Dựng model tạm chỉ để đọc/serialize dữ liệu công khai từ cache do hệ thống ghi.

        Args:
            data: Object cache theo cấu trúc _store_public_cache hoặc marker missing.

        Returns:
            Link chưa lưu, mật khẩu chỉ có marker; không dùng để ghi hoặc xác thực mật khẩu.

        Raises:
            NotFoundError: Cache đánh dấu không có link.
            ShortLinkExpiredError: Timestamp đã hết hạn.
        """
        if data.get("missing"):
            raise NotFoundError()
        expires_at = data.get("expires_at")
        if expires_at is not None and float(expires_at) <= timezone.now().timestamp():
            raise ShortLinkExpiredError()
        return ShortLink(
            id=data.get("id"),
            name=data.get("name") or "",
            description=data.get("description") or "",
            destination_url=data.get("destination_url") or "",
            # Chỉ để serializer biết link có khóa; không phải mã băm thật và không bao giờ được lưu.
            password_hash=LOCKED_MARKER if data.get("has_password") else "",
            auto_redirect_seconds=data.get("auto_redirect_seconds"),
        )

    def record_access(self, link: ShortLink, client_ip: str = "", user_agent: str = "") -> None:
        """Ghi nhận lượt truy cập và người vào liên kết rút gọn.

        Xử lý đồng thời (concurrency):
        - Khi 2 người (hoặc nhiều người) cùng truy cập tại cùng một thời điểm: F() expression tại tầng DB
          thực hiện phép cộng nguyên tử (atomic increment), tránh hoàn toàn tranh chấp race condition /
          lost update.
        - Phân biệt 2 người khác nhau ở cùng một địa chỉ IP (ví dụ cùng mạng Wi-Fi tại văn phòng/quán cà phê):
          kết hợp client_ip và user_agent thành một fingerprint duy nhất. 2 người dùng 2 thiết bị/trình duyệt
          khác nhau sẽ có 2 fingerprint khác nhau và cả 2 đều được cộng vào visitors_count.
        - Chống cộng trùng (deduplication / spam):
          + Trong vòng 3 giây: bỏ qua các click liên tiếp từ cùng một fingerprint (tránh double click /
            F5 reload tức thì).
          + Trong vòng 24 giờ: cùng một fingerprint chỉ được tính là 1 người vào (visitors_count), các lần
            sau chỉ tính là lượt truy cập (clicks_count).
        - Khi không có Redis: fallback cập nhật an toàn bằng F() expression trong DB.

        Args:
            link: Đối tượng ShortLink đang được truy cập.
            client_ip: Địa chỉ IP thực tế của client.
            user_agent: User-Agent của trình duyệt người xem.
        """
        if not link.pk:
            return

        ip_clean = client_ip.strip() if client_ip else "unknown"
        ua_clean = user_agent.strip() if user_agent else "unknown"
        raw_fingerprint = f"{ip_clean}:{ua_clean}".encode()
        fingerprint = hashlib.sha256(raw_fingerprint).hexdigest()[:16]

        is_new_visitor = True
        if self.cache_service.enabled:
            access_key = f"{_ACCESS_PREFIX}:{link.pk}"
            debounce_key = f"{access_key}:debounce:{fingerprint}"
            # SET NX gộp kiểm tra và ghi: hai request cùng dấu vết chỉ có một lượt được cộng.
            if not self.cache_service.set_if_absent(debounce_key, 1, _CLICK_DEBOUNCE_SECONDS):
                return
            visitor_key = f"{access_key}:visitor:{fingerprint}"
            is_new_visitor = self.cache_service.set_if_absent(visitor_key, 1, _VISITOR_WINDOW_SECONDS)

        self.repository.record_access(link.pk, is_new_visitor=is_new_visitor)

    @staticmethod
    def _validate_expiration(value: Any) -> None:
        """Kiểm thời điểm hết hạn mới do người dùng nhập.

        Args:
            value: Datetime có múi giờ, hoặc None để không giới hạn.

        Raises:
            ValidationError: Thời điểm không nằm trong tương lai.
        """
        if value is not None and value <= timezone.now():
            raise ValidationError(details={"expires_at": ["Thời điểm hết hạn phải ở tương lai."]})

    @staticmethod
    def _validate_destination(value: str) -> str:
        """Kiểm URL đích HTTP(S), chặn trang trung gian nội bộ để tránh chuỗi/vòng lặp.

        Args:
            value: URL đích chưa tin cậy, tối đa 2048 ký tự.

        Returns:
            URL gốc đã qua validator cú pháp, credential/control character và host/path nội bộ.

        Raises:
            ValidationError: URL không hợp lệ hoặc trỏ vào /s/ của host nội bộ đã cấu hình.
        """
        url = validate_public_url(value)
        parts = urlsplit(url)
        if (
            parts.hostname
            and parts.hostname.lower() in settings.SHORT_LINK_INTERNAL_HOSTS
            and parts.path.startswith("/s/")
        ):
            raise ValidationError(details={"destination_url": ["Không thể trỏ đến Short Link nội bộ."]})
        return url
