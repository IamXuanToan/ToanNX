"""Kiểm chống cộng trùng khi hai request cùng dấu vết truy cập đồng thời."""

import threading
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import Mock
from uuid import uuid4

from app.core.cache.cache_service import CacheService
from app.utilities.models.short_link import ShortLink
from app.utilities.repositories.short_link_repository import ShortLinkRepository
from app.utilities.services.short_link_service import ShortLinkService


def test_same_fingerprint_concurrent_requests_record_one_access() -> None:
    """Đọc rồi ghi cache riêng rẽ cho phép cả hai request lọt qua cửa chống double click."""
    repository = Mock(spec=ShortLinkRepository)
    cache = Mock(spec=CacheService)
    cache.enabled = True
    read_barrier = threading.Barrier(2)
    keys: set[str] = set()
    lock = threading.Lock()

    def read_together(key: str) -> None:
        """Ép hai lượt đọc cache cùng thấy miss như hai request tới cùng thời điểm.

        Args:
            key: Khóa cache do service cần đọc; nội dung không dùng vì cả hai đều cache miss.
        """
        read_barrier.wait(timeout=3)
        return None

    def acquire(key: str, value: object, ttl_seconds: int) -> bool:
        """Giả lập tính nguyên tử của Redis SET NX, không cần Redis ngoài.

        Args:
            key: Khóa cần chiếm.
            value: Giá trị được ghi, không ảnh hưởng kết quả khóa trong ca này.
            ttl_seconds: TTL của cửa chống trùng; không làm thời gian trôi trong ca đồng thời.

        Returns:
            True duy nhất cho request đầu đặt khóa mới.
        """
        with lock:
            if key in keys:
                return False
            keys.add(key)
            return True

    cache.get_json.side_effect = read_together
    cache.set_if_absent.side_effect = acquire
    service = ShortLinkService(repository=repository)
    service.cache_service = cache
    link = Mock(spec=ShortLink)
    link.pk = uuid4()

    def visit(index: int) -> None:
        """Gọi cùng dấu vết từ hai worker.

        Args:
            index: Số worker, không đưa vào dấu vết vì cần mô phỏng cùng trình duyệt.
        """
        service.record_access(link, client_ip="192.0.2.1", user_agent="QA same browser")

    with ThreadPoolExecutor(max_workers=2) as executor:
        list(executor.map(visit, range(2)))
    repository.record_access.assert_called_once_with(link.pk, is_new_visitor=True)
