"""Repository gốc: lớp truy cập dữ liệu DUY NHẤT (đọc + ghi) giữa service và ORM.

Luồng: url → view → service → repository → ORM.

- Đọc: queryset gốc **tự ẩn bản ghi đã xóa mềm** (lớp con gọi `super().get_queryset()` rồi thêm
  select_related/annotate), lấy theo id có `NotFoundError` chuẩn, các hàm tiện ích tìm/đếm.
  Lọc, tìm kiếm, sắp xếp, phân trang từ client do filter backend + pagination chuẩn của DRF
  xử lý trên queryset này.
- Ghi: gán audit (`created_by`, `updated_by`, `deleted_by`) nhất quán; đổi `IntegrityError` thành
  `ConflictError` trong savepoint (không làm hỏng transaction bao ngoài).
- Xóa: `delete` / `delete_where` là **xóa mềm** (mặc định). Xóa cứng chỉ khi thực sự cần (bảng nối, token,
  dữ liệu hết hạn giữ) và phải gọi tường minh `hard_delete` / `hard_delete_where`.

Repository KHÔNG chứa business logic.
"""

from collections.abc import Iterable
from typing import Any, cast

from django.contrib.auth import get_user_model
from django.core.exceptions import ObjectDoesNotExist
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, models, transaction
from django.db.models import Q, QuerySet
from django.utils import timezone

from app.core.context.user_context import get_current_user
from app.core.exceptions.conflict_error import ConflictError
from app.core.exceptions.not_found_error import NotFoundError
from app.core.models.core_model import CoreModel
from app.core.tracking.journal_tracker import JournalTracker

_LOOKUP_ERRORS = (ObjectDoesNotExist, DjangoValidationError, ValueError)
_FIELD_NAMES: dict[type, frozenset[str]] = {}


class CoreRepository[M: models.Model]:
    """Lớp truy cập dữ liệu dùng chung cho truy vấn, thao tác ghi và xóa mềm của model.

    Attributes:
        model: Lớp model được quản lý.
    """

    model: type[M]

    # ==================================================================
    # Đọc
    # ==================================================================
    def get_queryset(self) -> QuerySet[M]:
        """Queryset gốc, đã bỏ bản ghi xóa mềm; lớp con gọi `super()` rồi thêm select_related/annotate.

        Returns:
            QuerySet gốc.
        """
        queryset = self.model._default_manager.all()
        return queryset.filter(deleted_at__isnull=True) if self.has_soft_delete() else queryset

    def get_queryset_with_deleted(self) -> QuerySet[M]:
        """Queryset gồm cả bản ghi đã xóa mềm (khôi phục, kiểm trùng toàn bảng, dọn dẹp).

        Returns:
            QuerySet.
        """
        return self.model._default_manager.all()

    def get_all(self, *ordering: str) -> QuerySet[M]:
        """Tất cả bản ghi của queryset gốc.

        Args:
            *ordering: Field sắp xếp (tùy chọn).

        Returns:
            QuerySet.
        """
        queryset = self.get_queryset()
        return queryset.order_by(*ordering) if ordering else queryset

    def filter(self, *conditions: Q, **filters: Any) -> QuerySet[M]:
        """Lọc theo điều kiện Q và/hoặc keyword.

        Args:
            *conditions: Điều kiện Q.
            **filters: Điều kiện keyword.

        Returns:
            QuerySet đã lọc.
        """
        return self.get_queryset().filter(*conditions, **filters)

    def exclude(self, **filters: Any) -> QuerySet[M]:
        """Loại trừ theo điều kiện.

        Args:
            **filters: Điều kiện keyword.

        Returns:
            QuerySet.
        """
        return self.get_queryset().exclude(**filters)

    def get_by_id(self, pk: Any) -> M:
        """Lấy theo id.

        Args:
            pk: Khóa chính.

        Returns:
            Bản ghi.

        Raises:
            NotFoundError: Không tồn tại hoặc id sai định dạng.
        """
        try:
            return self.get_queryset().get(pk=pk)
        except _LOOKUP_ERRORS as exc:
            raise NotFoundError() from exc

    def find_by_id(self, pk: Any) -> M | None:
        """Lấy theo id, không có thì None.

        Args:
            pk: Khóa chính.

        Returns:
            Bản ghi hoặc None.
        """
        try:
            return self.get_queryset().filter(pk=pk).first()
        except _LOOKUP_ERRORS:
            return None

    def find_one(self, **filters: Any) -> M | None:
        """Bản ghi đầu tiên khớp điều kiện.

        Args:
            **filters: Điều kiện.

        Returns:
            Bản ghi hoặc None.
        """
        return self.get_queryset().filter(**filters).first()

    def exists(self, **filters: Any) -> bool:
        """Có bản ghi khớp điều kiện hay không.

        Args:
            **filters: Điều kiện.

        Returns:
            True nếu tồn tại.
        """
        return self.get_queryset().filter(**filters).exists()

    def count(self, **filters: Any) -> int:
        """Đếm bản ghi khớp điều kiện.

        Args:
            **filters: Điều kiện.

        Returns:
            Số bản ghi.
        """
        return self.get_queryset().filter(**filters).count()

    def values_list(self, field: str, **filters: Any) -> list[Any]:
        """Danh sách giá trị của một field.

        Args:
            field: Tên field.
            **filters: Điều kiện.

        Returns:
            Danh sách giá trị.
        """
        return list(self.get_queryset().filter(**filters).values_list(field, flat=True))

    def get_for_update(self, pk: Any, *, include_deleted: bool = False) -> M:
        """Lấy và khóa dòng (SELECT ... FOR UPDATE OF <bảng>). Phải gọi trong transaction.

        Bản ghi đã xóa mềm coi như không tồn tại, trừ khi `include_deleted=True`.

        Args:
            pk: Khóa chính.
            include_deleted: Lấy cả bản ghi đã xóa mềm.

        Returns:
            Bản ghi đã khóa.

        Raises:
            NotFoundError: Không tồn tại hoặc đã xóa mềm.
        """
        queryset = self.model._default_manager.select_for_update(of=("self",))
        if not include_deleted and self.has_soft_delete():
            queryset = queryset.filter(deleted_at__isnull=True)
        try:
            return queryset.get(pk=pk)
        except _LOOKUP_ERRORS as exc:
            raise NotFoundError() from exc

    # ==================================================================
    # Ghi
    # ==================================================================
    def lock_owner(self, owner_id: Any) -> None:
        """Khóa user làm mốc tuần tự hóa kiểm quota trong transaction của service.

        Args:
            owner_id: Khóa user chủ sở hữu; user không tồn tại thì không khóa.

        Giữ truy vấn trong repository để core không phụ thuộc repository module system.
        Khóa được giữ đến khi transaction bao ngoài kết thúc.
        """
        get_user_model()._default_manager.select_for_update().filter(pk=owner_id).first()

    def get_or_create(self, *, defaults: dict[str, Any], actor: Any = None, **lookup: Any) -> tuple[M, bool]:
        """Tìm theo khóa hoặc tạo mặc định có audit, không ghi đè bản ghi đã có.

        Args:
            defaults: Giá trị chỉ dùng khi tạo mới.
            actor: Người thực hiện; None dùng actor trong context.
            **lookup: Khóa tìm kiếm được service chốt, cần ràng buộc unique khi chạy đồng thời.

        Returns:
            Bản ghi và cờ True nếu vừa tạo; bản ghi đã xóa mềm không nằm trong tập tìm.

        Raises:
            ConflictError: Dữ liệu tạo mới vi phạm ràng buộc khác khóa tìm kiếm.
        """
        fields = dict(defaults)
        if self.has_audit():
            resolved = self.resolve_actor(actor)
            fields.setdefault("created_by", resolved)
            fields.setdefault("updated_by", resolved)
        try:
            with transaction.atomic():
                # Không mang annotation/join phục vụ danh sách vào truy vấn ghi của repository con.
                return CoreRepository.get_queryset(self).get_or_create(defaults=fields, **lookup)
        except IntegrityError as exc:
            raise ConflictError() from exc

    def update_or_create(
        self,
        *,
        defaults: dict[str, Any],
        actor: Any = None,
        include_deleted: bool = False,
        **lookup: Any,
    ) -> tuple[M, bool]:
        """Tìm và khóa bản ghi để cập nhật, hoặc tạo mới có audit trong savepoint.

        Args:
            defaults: Các field nghiệp vụ cần tạo hoặc cập nhật.
            actor: Người thực hiện; None dùng actor trong context.
            include_deleted: Tìm cả bản ghi đã xóa khi nghiệp vụ cho phép khôi phục tường minh.
            **lookup: Khóa tìm kiếm được service chốt, cần unique để tránh tạo trùng đồng thời.

        Returns:
            Bản ghi và cờ True nếu vừa tạo; mặc định không khôi phục bản ghi đã xóa mềm.
            Khi include_deleted=True, caller khai deleted_at/deleted_by trong defaults để khôi phục.

        Raises:
            ConflictError: Dữ liệu tạo hoặc cập nhật vi phạm ràng buộc.
        """
        fields = dict(defaults)
        creation_fields = dict(defaults)
        if self.has_audit():
            resolved = self.resolve_actor(actor)
            fields.setdefault("updated_by", resolved)
            creation_fields.setdefault("created_by", resolved)
            creation_fields.setdefault("updated_by", resolved)
        try:
            with transaction.atomic():
                # Queryset chi tiết có thể chứa LEFT JOIN/GROUP BY, không khóa được trên PostgreSQL.
                queryset = (
                    CoreRepository.get_queryset_with_deleted(self)
                    if include_deleted
                    else CoreRepository.get_queryset(self)
                )
                return queryset.update_or_create(defaults=fields, create_defaults=creation_fields, **lookup)
        except IntegrityError as exc:
            raise ConflictError() from exc

    def create(self, *, actor: Any | None = None, **fields: Any) -> M:
        """Tạo bản ghi kèm audit.

        Args:
            actor: Người thực hiện; mặc định lấy từ context.
            **fields: Giá trị field.

        Returns:
            Bản ghi đã lưu.

        Raises:
            ConflictError: Vi phạm ràng buộc.
        """
        instance = self.model(**fields)
        self.apply_audit(instance, actor, created=True)
        self.save(instance)
        return instance

    def update(self, instance: M, *, actor: Any | None = None, **fields: Any) -> M:
        """Cập nhật các field thực sự thay đổi, kèm audit.

        Args:
            instance: Bản ghi.
            actor: Người thực hiện.
            **fields: Field và giá trị mới.

        Returns:
            Bản ghi đã cập nhật.
        """
        changed = [name for name, value in fields.items() if getattr(instance, name) != value]
        if not changed:
            return instance

        for name in changed:
            setattr(instance, name, fields[name])
        audit_fields = self.apply_audit(instance, actor, created=False)
        self.save(instance, update_fields=[*changed, *audit_fields])
        return instance

    def delete(self, instance: M, *, actor: Any | None = None) -> M:
        """Xóa mềm (mặc định của hệ thống): gán `deleted_at`, `deleted_by`.

        Args:
            instance: Bản ghi.
            actor: Người thực hiện.

        Returns:
            Bản ghi đã đánh dấu xóa.

        Raises:
            TypeError: Model không có `deleted_at` (khi đó phải gọi `hard_delete` tường minh).
        """
        self._require_soft_delete()
        resolved = self.resolve_actor(actor)
        if isinstance(instance, CoreModel):
            # Gán deleted_at/deleted_by và thêm hậu tố cho field unique (giải phóng email/mã/slug).
            fields = ["deleted_at", "deleted_by", *instance.mark_deleted(resolved)]
        else:
            # Model riêng chỉ có `deleted_at` (ví dụ phiên đăng nhập).
            instance.deleted_at = timezone.now()  # type: ignore[attr-defined]  # đã kiểm có deleted_at
            fields = ["deleted_at"]
        audit_fields = self.apply_audit(instance, resolved, created=False)
        self.save(instance, update_fields=[*fields, *audit_fields])
        return instance

    def delete_where(self, *, actor: Any | None = None, **filters: Any) -> int:
        """Xóa mềm các bản ghi chưa xóa khớp điều kiện, từng bản qua `delete` (khóa dòng, hậu tố unique,
        journal giống xóa đơn).

        Args:
            actor: Người thực hiện.
            **filters: Điều kiện.

        Returns:
            Số bản ghi đã xóa mềm.

        Raises:
            TypeError: Model không có `deleted_at`.
        """
        self._require_soft_delete()
        resolved = self.resolve_actor(actor)
        queryset = self.model._default_manager.select_for_update(of=("self",)).order_by("pk")
        instances = list(queryset.filter(deleted_at__isnull=True, **filters))
        for instance in instances:
            self.delete(instance, actor=resolved)
        return len(instances)

    def hard_delete(self, instance: M) -> None:
        """Xóa cứng một bản ghi. Chỉ dùng khi thực sự cần (bảng nối, token, model không có `deleted_at`).

        Args:
            instance: Bản ghi.
        """
        instance.delete()

    def hard_delete_where(self, **filters: Any) -> int:
        """Xóa cứng các bản ghi khớp điều kiện (kể cả đã xóa mềm). Chỉ dùng khi thực sự cần.

        Args:
            **filters: Điều kiện.

        Returns:
            Tổng số bản ghi đã xóa, gồm bản ghi liên quan bị xóa cascade theo Django.
        """
        deleted, _ = self.model._default_manager.filter(**filters).delete()
        return deleted

    def update_where(self, values: dict[str, Any], *, actor: Any | None = None, **filters: Any) -> int:
        """Cập nhật hàng loạt (`QuerySet.update`), tự gán `updated_by` nếu model có audit.

        Args:
            values: Giá trị mới.
            actor: Người thực hiện.
            **filters: Điều kiện.

        Returns:
            Số bản ghi đã cập nhật.
        """
        payload = dict(values)
        if self.has_audit():
            payload.setdefault("updated_by", self.resolve_actor(actor))
        if self.has_field("updated_at"):
            payload.setdefault("updated_at", timezone.now())
        if self._tracks(payload):
            # Model có JournalTracker: lưu từng bản ghi để lịch sử nhận đủ giá trị cũ/mới.
            instances = list(self.model._default_manager.select_for_update(of=("self",)).filter(**filters))
            for instance in instances:
                for name, value in payload.items():
                    setattr(instance, name, value)
                self.save(instance, update_fields=list(payload))
            return len(instances)
        return self.model._default_manager.filter(**filters).update(**payload)

    def bulk_create(self, instances: Iterable[M], *, actor: Any | None = None) -> list[M]:
        """Tạo hàng loạt kèm audit (`bulk_create` không gọi `save()`).

        Args:
            instances: Bản ghi chưa lưu.
            actor: Người thực hiện.

        Returns:
            Bản ghi đã tạo.

        Raises:
            ConflictError: Vi phạm ràng buộc khi tạo; transaction của cả lô bị hoàn tác.
        """
        items = list(instances)
        for item in items:
            self.apply_audit(item, actor, created=True)
        try:
            with transaction.atomic():
                created = cast(list[M], self.model._default_manager.bulk_create(items))
                for item in created:
                    if isinstance(item, JournalTracker):
                        item.journal_record_created()  # bulk_create không gọi save()
                return created
        except IntegrityError as exc:
            raise ConflictError() from exc

    def save(self, instance: M, update_fields: list[str] | None = None) -> None:
        """Lưu trong savepoint; lỗi toàn vẹn thành ConflictError.

        Args:
            instance: Bản ghi.
            update_fields: Chỉ ghi các field này.

        Raises:
            ConflictError: Vi phạm ràng buộc.
        """
        try:
            with transaction.atomic():
                instance.save(update_fields=update_fields)
        except IntegrityError as exc:
            raise ConflictError() from exc

    # ==================================================================
    # Audit
    # ==================================================================
    def has_field(self, name: str) -> bool:
        """Model có field `name` hay không (cache theo lớp model).

        Args:
            name: Tên field.

        Returns:
            True nếu có.
        """
        names = _FIELD_NAMES.get(self.model)
        if names is None:
            names = frozenset(field.name for field in self.model._meta.get_fields())
            _FIELD_NAMES[self.model] = names
        return name in names

    def has_audit(self) -> bool:
        """Model có field audit của CoreModel hay không.

        Returns:
            True nếu có `created_by` và `updated_by`.
        """
        return self.has_field("created_by") and self.has_field("updated_by")

    def has_soft_delete(self) -> bool:
        """Model hỗ trợ xóa mềm hay không.

        Returns:
            True nếu có `deleted_at`.
        """
        return self.has_field("deleted_at")

    def _require_soft_delete(self) -> None:
        """Chặn xóa mềm trên model không có `deleted_at` (tránh lặng lẽ xóa cứng).

        Raises:
            TypeError: Model không hỗ trợ xóa mềm.
        """
        if not self.has_soft_delete():
            raise TypeError(
                f"{self.model.__name__} không có deleted_at: gọi hard_delete nếu thực sự cần xóa cứng."
            )

    def _tracks(self, values: dict[str, Any]) -> bool:
        """Xác định cập nhật có cần lưu từng bản ghi để giữ lịch sử không.

        Args:
            values: Các field hoặc attname FK và giá trị dự định cập nhật.

        Returns:
            True khi model theo dõi lịch sử và có field được theo dõi hoặc deleted_at.
        """
        if not (isinstance(self.model, type) and issubclass(self.model, JournalTracker)):
            return False
        tracked = {field.name for field in self.model.journal_tracked_fields()}
        tracked |= {field.attname for field in self.model.journal_tracked_fields()}
        return bool(tracked & set(values)) or "deleted_at" in values

    @staticmethod
    def resolve_actor(actor: Any | None) -> Any | None:
        """Người thực hiện: tường minh trước, sau đó tới context.

        Args:
            actor: Người thực hiện truyền vào.

        Returns:
            Người thực hiện hoặc None.
        """
        return actor if actor is not None else get_current_user()

    def apply_audit(self, instance: M, actor: Any | None, *, created: bool) -> list[str]:
        """Gán audit nếu model có.

        Args:
            instance: Bản ghi.
            actor: Người thực hiện.
            created: True khi tạo mới (gán cả `created_by`).

        Returns:
            Các field audit đã đổi (để đưa vào update_fields).
        """
        if not self.has_audit():
            return []
        resolved = self.resolve_actor(actor)
        if created:
            instance.created_by = resolved  # type: ignore[attr-defined]  # đã kiểm tra has_audit
        instance.updated_by = resolved  # type: ignore[attr-defined]  # đã kiểm tra has_audit
        return ["updated_at", "updated_by"]
