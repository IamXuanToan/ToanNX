"""Redis giả trong bộ nhớ cho test (đủ các lệnh `CacheService` dùng), đếm số lệnh đã gọi."""

import time
from typing import Any


class FakeRedis:
    """Hỗ trợ get/set(ex)/delete/incr/expire; `fail=True` thì mọi lệnh ném lỗi như Redis sập."""

    def __init__(self, *, fail: bool = False) -> None:
        """Khởi tạo kho rỗng.

        Args:
            fail: Mọi lệnh ném `ConnectionError`.
        """
        self.data: dict[str, Any] = {}
        self.expires: dict[str, float] = {}
        self.commands = 0
        self.fail = fail

    def _tick(self) -> None:
        """Đếm một lệnh Redis giả và mô phỏng lỗi kết nối khi fail được bật.

        Raises:
            ConnectionError: Redis giả đang được cấu hình fail=True để mô phỏng mất kết nối.
        """
        self.commands += 1
        if self.fail:
            raise ConnectionError("redis down")

    def _alive(self, key: str) -> bool:
        """Kiểm khóa Redis giả còn tồn tại, xóa dữ liệu và TTL khi khóa đã hết hạn.

        Args:
            key: Khóa cấu hình hoặc cache cần tra cứu.

        Returns:
            True khi khóa tồn tại và chưa hết TTL; False khi thiếu hoặc bị xóa do hết hạn.
        """
        expires = self.expires.get(key)
        if expires is not None and expires <= time.monotonic():
            self.data.pop(key, None)
            self.expires.pop(key, None)
        return key in self.data

    def get(self, key: str) -> Any | None:
        """Đọc khóa Redis giả, có áp dụng TTL và đếm lệnh.

        Args:
            key: Khóa cấu hình hoặc cache cần tra cứu.

        Returns:
            Giá trị khóa còn hạn; None khi khóa không tồn tại hoặc đã hết hạn.
        """
        self._tick()
        return self.data[key] if self._alive(key) else None

    def set(self, key: str, value: Any, ex: int | None = None, nx: bool = False) -> bool | None:
        """Ghi khóa Redis giả, hỗ trợ TTL EX và điều kiện chỉ ghi khi chưa tồn tại NX.

        Args:
            key: Khóa cấu hình hoặc cache cần tra cứu.
            value: Giá trị trường hoặc biểu thức cần kiểm tra và chuyển đổi.
            ex: TTL tính bằng giây khi giả lập SET EX; None để khóa không hết hạn. Mặc định None.
            nx: Cờ chỉ ghi khóa khi khóa chưa tồn tại hoặc đã hết hạn. Mặc định False.

        Returns:
            True khi ghi khóa thành công; None khi NX không cho ghi đè khóa còn tồn tại.
        """
        self._tick()
        if nx and self._alive(key):
            return None
        self.data[key] = str(value)
        if ex is not None:
            self.expires[key] = time.monotonic() + ex
        else:
            self.expires.pop(key, None)
        return True

    def delete(self, *keys: str) -> int:
        """Xóa các khóa Redis giả và trả số khóa còn tồn tại đã bị xóa.

        Args:
            *keys: Các khóa được dùng để chọn hoặc kiểm dữ liệu.

        Returns:
            Số khóa còn tồn tại đã được xóa; các khóa hết hạn không được cộng vào kết quả.
        """
        self._tick()
        removed = 0
        for key in keys:
            if self._alive(key):
                removed += 1
            self.data.pop(key, None)
            self.expires.pop(key, None)
        return removed

    def incr(self, key: str) -> int:
        """Tăng giá trị số của khóa Redis giả, khởi tạo bằng 1 khi chưa tồn tại.

        Args:
            key: Khóa cấu hình hoặc cache cần tra cứu.

        Returns:
            Giá trị số nguyên mới sau khi tăng khóa; khởi tạo bằng 1 nếu khóa không tồn tại.
        """
        self._tick()
        value = int(self.data[key]) + 1 if self._alive(key) else 1
        self.data[key] = str(value)
        return value

    def expire(self, key: str, seconds: int) -> bool:
        """Đặt TTL mới cho khóa Redis giả nếu khóa đang tồn tại.

        Args:
            key: Khóa cấu hình hoặc cache cần tra cứu.
            seconds: TTL mới của khóa Redis giả, tính bằng giây.

        Returns:
            True khi cập nhật TTL cho khóa còn tồn tại, False khi khóa không có hoặc đã hết hạn.
        """
        self._tick()
        if not self._alive(key):
            return False
        self.expires[key] = time.monotonic() + seconds
        return True

    def ttl(self, key: str) -> int:
        """TTL còn lại (giây), -1 nếu không hết hạn, -2 nếu không có khóa (chỉ dùng trong test).

        Args:
            key: Khóa cấu hình hoặc cache cần tra cứu.

        Returns:
            Số giây TTL còn lại; -1 khi không đặt TTL và -2 khi không có khóa.
        """
        if not self._alive(key):
            return -2
        expires = self.expires.get(key)
        return -1 if expires is None else int(expires - time.monotonic())
