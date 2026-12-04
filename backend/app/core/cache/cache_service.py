"""Cache dùng chung trên Redis (Upstash) — chỉ để tăng tốc, không bao giờ là nguồn dữ liệu gốc.

- `REDIS_URL` trống (local, pytest) → `enabled` False, mọi lệnh đọc trả về như cache miss.
- Redis lỗi hoặc hết hạn mức lệnh → ghi log cảnh báo, tạm ngắt `_OUTAGE_SECONDS` giây (không chờ timeout ở
  từng request), nơi gọi tự dùng dự phòng (PostgreSQL). Không bao giờ ném lỗi ra nơi gọi.
- Khóa không có tiền tố tên dự án (`<module>:<resource>:...`), luôn có TTL. Giá trị lưu dạng JSON.
- Ngân sách lệnh: xem `docs/architecture/infrastructure.md` §3.3 (gói free 500.000 lệnh/tháng).
"""

import json
import logging
import threading
import time
from typing import Any, ClassVar

from django.conf import settings

logger = logging.getLogger(__name__)

# Timeout kết nối và mỗi lệnh (giây): Redis chậm thì coi như không có, không làm chậm request.
_SOCKET_TIMEOUT_SECONDS = 1.0
# Sau một lần lỗi, bỏ qua Redis trong khoảng này.
_OUTAGE_SECONDS = 30.0
_VERSION_SUFFIX = ":ver"
# Upstash chỉ nhận kết nối TLS: URL `redis://...upstash.io` bị server đóng ngay, nên tự nâng lên `rediss://`.
_TLS_ONLY_HOST_SUFFIX = ".upstash.io"
# Khóa version của namespace sống lâu hơn mọi dữ liệu dùng nó.
_VERSION_TTL_SECONDS = 30 * 24 * 3600


class CacheService:
    """Bọc client Redis dùng chung cho cả process (kết nối tạo lười, dùng lại giữa các request)."""

    _lock: ClassVar[threading.Lock] = threading.Lock()
    _client: ClassVar[Any | None] = None
    _client_url: ClassVar[str] = ""
    _down_until: ClassVar[float] = 0.0

    @property
    def enabled(self) -> bool:
        """Kiểm cấu hình Redis, không thử kết nối hoặc bỏ qua trạng thái tạm ngắt.

        Returns:
            True khi REDIS_URL có giá trị; không đảm bảo Redis đang truy cập được.
        """
        return bool(settings.REDIS_URL)

    # ------------------------------------------------------------------ giá trị
    def get_json(self, key: str) -> Any | None:
        """Đọc JSON và coi dữ liệu hỏng như cache miss.

        Args:
            key: Khóa cache cần đọc.

        Returns:
            Giá trị JSON đã giải mã, hoặc None khi thiếu, hỏng, Redis tắt hay lỗi.
        """
        raw = self._run("get", lambda client: client.get(key))
        if raw is None:
            return None
        try:
            return json.loads(raw)
        except (TypeError, ValueError):
            return None

    def set_json(self, key: str, value: Any, ttl_seconds: int) -> None:
        """Mã hóa JSON và ghi cache có TTL; lỗi Redis được log rồi bỏ qua.

        Args:
            key: Khóa cache cần ghi.
            value: Giá trị JSON; kiểu khác được chuyển thành chuỗi qua default=str.
            ttl_seconds: Thời gian sống tính bằng giây, tối thiểu một giây.
        """
        payload = json.dumps(value, ensure_ascii=False, separators=(",", ":"), default=str)
        self._run("set", lambda client: client.set(key, payload, ex=max(1, int(ttl_seconds))))

    def set_if_absent(self, key: str, value: Any, ttl_seconds: int) -> bool:
        """Đặt khóa có TTL nếu chưa tồn tại, cho phép tiếp tục khi Redis không sẵn sàng.

        Args:
            key: Khóa chống xử lý trùng hoặc khóa phối hợp tạm thời.
            value: Giá trị mã hóa JSON để lưu khi khóa chưa tồn tại.
            ttl_seconds: Thời gian sống tính bằng giây, tối thiểu một giây.

        Returns:
            False nếu khóa đã tồn tại; True khi ghi mới hoặc Redis tắt/lỗi.
            Không dùng kết quả này thay ràng buộc toàn vẹn dữ liệu trong DB.
        """
        if not self._available():
            return True
        payload = json.dumps(value, ensure_ascii=False, separators=(",", ":"), default=str)
        sentinel = object()
        acquired: list[bool] = []

        def run(client: Any) -> object:
            """Giữ riêng kết quả NX thất bại để không nhầm với lỗi Redis.

            Args:
                client: Client Redis đã được khởi tạo.

            Returns:
                Kết quả SET hoặc sentinel khi khóa đã có; ghi trạng thái vào acquired.
            """
            result = client.set(key, payload, nx=True, ex=max(1, int(ttl_seconds)))
            acquired.append(bool(result))
            return result if result is not None else sentinel

        outcome = self._run("set_if_absent", run)
        if outcome is None:
            return True
        return bool(acquired[0]) if acquired else False

    def delete(self, *keys: str) -> None:
        """Xóa các khóa nếu có; lỗi Redis được log rồi bỏ qua.

        Args:
            *keys: Các khóa cần xóa; danh sách rỗng không phát lệnh Redis.
        """
        if keys:
            self._run("delete", lambda client: client.delete(*keys))

    # ------------------------------------------------------------------ bộ đếm
    def incr_window(self, key: str, ttl_seconds: int) -> int | None:
        """Tăng bộ đếm của một cửa sổ; TTL chỉ đặt ở lần đầu (trung bình ~1 lệnh mỗi lần gọi).

        Args:
            key: Khóa riêng của cửa sổ cần đếm.
            ttl_seconds: Thời gian giữ bộ đếm tính bằng giây, tối thiểu một giây.

        Returns:
            Giá trị sau khi tăng; None khi Redis tắt/lỗi (nơi gọi dùng dự phòng).
        """

        def run(client: Any) -> int:
            """Tăng bộ đếm và gắn TTL khi khóa vừa được tạo.

            Args:
                client: Client Redis đã được khởi tạo.

            Returns:
                Số lượt của cửa sổ sau khi tăng.
            """
            count = int(client.incr(key))
            if count == 1:
                client.expire(key, max(1, int(ttl_seconds)))
            return count

        result = self._run("incr", run)
        return None if result is None else int(result)

    # ------------------------------------------------------------------ version theo namespace
    def namespace_version(self, namespace: str) -> int | None:
        """Đọc version để tạo khóa cache công khai của namespace.

        Args:
            namespace: Nhóm dữ liệu dùng chung version, chưa gồm hậu tố :ver.

        Returns:
            Version nguyên, 0 khi chưa có hoặc dữ liệu hỏng; None khi Redis tắt/lỗi.
        """
        if not self._available():
            return None
        raw = self._run("get", lambda client: client.get(f"{namespace}{_VERSION_SUFFIX}"))
        if raw is None:
            return None if not self._available() else 0
        try:
            return int(raw)
        except (TypeError, ValueError):
            return 0

    def bump_namespace(self, namespace: str) -> None:
        """Tăng version và gia hạn khóa version; dữ liệu cache cũ tự hết theo TTL.

        Args:
            namespace: Nhóm dữ liệu công khai cần làm mất hiệu lực cache cũ.
        """
        key = f"{namespace}{_VERSION_SUFFIX}"

        def run(client: Any) -> None:
            """Tăng version và giữ khóa lâu hơn các giá trị cache phụ thuộc.

            Args:
                client: Client Redis đã được khởi tạo.
            """
            client.incr(key)
            client.expire(key, _VERSION_TTL_SECONDS)

        self._run("bump", run)

    # ------------------------------------------------------------------ nội bộ
    def _available(self) -> bool:
        """Kiểm cấu hình và thời gian tạm ngắt mà không gọi Redis.

        Returns:
            True khi có URL và đã qua thời gian nghỉ sau lần lỗi gần nhất.
        """
        return self.enabled and time.monotonic() >= CacheService._down_until

    def _run(self, operation: str, command: Any) -> Any:
        """Chạy lệnh cache; lỗi thì log loại lỗi, tạm ngắt Redis và trả None.

        Args:
            operation: Tên thao tác dùng trong log, không chứa dữ liệu bí mật.
            command: Callback nhận Redis client và thực hiện thao tác.

        Returns:
            Kết quả callback, hoặc None khi Redis tắt, tạm ngắt hay lỗi.
        """
        if not self._available():
            return None
        try:
            return command(self._get_client())
        except Exception as exc:  # noqa: BLE001 - Redis chỉ để tăng tốc, lỗi không được làm hỏng request
            CacheService._down_until = time.monotonic() + _OUTAGE_SECONDS
            logger.warning("cache.unavailable op=%s error=%s", operation, type(exc).__name__)
            return None

    @staticmethod
    def normalize_url(url: str) -> str:
        """Dùng TLS cho host Upstash dù URL ghi `redis://` (Upstash từ chối kết nối không mã hóa).

        Args:
            url: `REDIS_URL` như cấu hình.

        Returns:
            URL dùng để kết nối.
        """
        scheme, _, rest = url.partition("://")
        host = rest.rsplit("@", 1)[-1].split(":", 1)[0].split("/", 1)[0]
        if scheme == "redis" and host.endswith(_TLS_ONLY_HOST_SUFFIX):
            return f"rediss://{rest}"
        return url

    @classmethod
    def _get_client(cls) -> Any:
        """Tạo lười hoặc dùng lại Redis client theo URL cấu hình hiện tại.

        Returns:
            Client Redis có timeout; khóa thread bảo vệ lúc tạo và thay client.
        """
        url = cls.normalize_url(settings.REDIS_URL)
        with cls._lock:
            if cls._client is None or cls._client_url not in (url, settings.REDIS_URL):
                import redis  # noqa: PLC0415 - chỉ nạp khi thật sự dùng Redis

                cls._client = redis.Redis.from_url(
                    url,
                    socket_connect_timeout=_SOCKET_TIMEOUT_SECONDS,
                    socket_timeout=_SOCKET_TIMEOUT_SECONDS,
                    retry_on_timeout=False,
                    decode_responses=True,
                )
                cls._client_url = url
            return cls._client

    @classmethod
    def use_client(cls, client: Any | None, url: str = "") -> None:
        """Gắn client sẵn (test dùng Redis giả) hoặc bỏ client (None).

        Args:
            client: Client có `get/set/delete/incr/expire`.
            url: URL ứng với client (phải bằng `settings.REDIS_URL` để được dùng).
        """
        with cls._lock:
            cls._client = client
            cls._client_url = url if client is not None else ""
            cls._down_until = 0.0
