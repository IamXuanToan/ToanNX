"""Fixture dùng chung. Test chạy trên DB `test_toannx` do pytest-django tạo."""

from collections.abc import Callable, Generator
from typing import Any

import pytest
from django.conf import settings as django_settings
from pytest_django import DjangoDbBlocker
from pytest_django.plugin import blocking_manager_key
from rest_framework.test import APIClient

from app.core.cache.cache_service import CacheService
from app.core.tests.helpers.fake_redis import FakeRedis
from app.core.tests.helpers.seed_data_snapshot import (
    restore_seed_data,
    reused_test_db_lost_seed,
    serialize_seed_data,
    uses_transactional_db,
)
from app.system.models.user import User
from app.system.tests.factories.staff_factory import StaffFactory
from app.system.tests.factories.superuser_factory import SuperuserFactory
from app.system.tests.factories.user_factory import DEFAULT_PASSWORD, UserFactory
from app.system.tests.helpers.permission_helper import grant

# Test chỉ chạy trên PostgreSQL ở máy này: DB cloud (Neon…) chậm, dễ timeout và có thể là dữ liệu thật.
LOCAL_DB_HOSTS = {"localhost", "127.0.0.1", "::1"}

# Snapshot dữ liệu seed chụp ngay sau khi dựng DB test và cờ "DB vừa bị flush, cần nạp lại".
SEED_SNAPSHOT_KEY = pytest.StashKey[str]()
SEED_DIRTY_KEY = pytest.StashKey[bool]()


def pytest_sessionstart(session: pytest.Session) -> None:
    """Dừng ngay nếu `DATABASE_URL` không trỏ về PostgreSQL local (xem `backend/.env.local`).

    Args:
        session: Phiên chạy pytest hiện tại được hook nhận từ framework.
    """
    host = django_settings.DATABASES["default"].get("HOST") or "localhost"
    if host not in LOCAL_DB_HOSTS:
        pytest.exit(
            f"Test phải chạy trên PostgreSQL local, DATABASE_URL đang trỏ tới {host!r}. "
            "Tạo backend/.env.local với DATABASE_URL=postgresql://...@localhost:5432/toannx.",
            returncode=2,
        )


@pytest.fixture(autouse=True)
def _no_external_services(settings: Any) -> None:
    """Không gọi dịch vụ ngoài trong test (R2 Usage API, R2, Firebase, Upstash) dù `.env` có khóa thật.

    Cloudflare R2 dùng gói miễn phí giới hạn lượt gọi; test cần thì tự đặt lại setting trong test đó.

    Args:
        settings: Fixture settings cho phép thay cấu hình Django trong phạm vi test hiện tại.
    """
    settings.CLOUDFLARE_API_TOKEN = ""
    settings.CLOUDFLARE_R2_ACCOUNT_ID = ""
    settings.CLOUDFLARE_R2_BUCKET_NAME = ""
    settings.CLOUDFLARE_R2_PRIVATE_BUCKET_NAME = ""
    settings.FIREBASE_PROJECT_ID = ""
    settings.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64 = ""
    # Upstash: không dùng Redis/QStash thật (gói free giới hạn lệnh/tin); test cần thì dùng `fake_redis`.
    settings.REDIS_URL = ""
    settings.QSTASH_TOKEN = ""
    settings.QSTASH_CURRENT_SIGNING_KEY = ""
    settings.QSTASH_NEXT_SIGNING_KEY = ""
    settings.TELEGRAM_BOT_TOKEN = ""
    settings.TELEGRAM_BOT_USERNAME = ""
    settings.XKIRO_API_BASE = ""
    settings.XKIRO_API_KEY = ""
    settings.GEMINI_API_KEY = ""
    CacheService.use_client(None)


@pytest.fixture(autouse=True)
def _fast_hasher(settings: Any) -> None:
    """Hasher nhanh cho test (cấu hình thật dùng Argon2, có test riêng).

    Args:
        settings: Fixture settings cho phép thay cấu hình Django trong phạm vi test hiện tại.
    """
    settings.PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]


@pytest.fixture(autouse=True)
def _isolated_media(settings: Any, tmp_path: Any) -> None:
    """Mỗi test ghi file vào thư mục tạm, không đụng `backend/media` của dev.

    Args:
        settings: Fixture settings cho phép thay cấu hình Django trong phạm vi test hiện tại.
        tmp_path: Thư mục tạm riêng của test để lưu file công khai và riêng tư.
    """
    media_dir = str(tmp_path / "media")
    private_dir = str(tmp_path / "private_media")
    settings.MEDIA_ROOT = media_dir
    settings.PRIVATE_MEDIA_ROOT = private_dir
    settings.PRIVATE_STORAGE_ENABLED = True
    settings.MEDIA_URL = "/media/"
    settings.STORAGES = {
        **settings.STORAGES,
        "default": {
            "BACKEND": "django.core.files.storage.FileSystemStorage",
            "OPTIONS": {"location": media_dir, "base_url": "/media/"},
        },
        "private": {
            "BACKEND": "django.core.files.storage.FileSystemStorage",
            "OPTIONS": {"location": private_dir, "base_url": None},
        },
    }


@pytest.fixture(scope="session")
def django_db_createdb(request: pytest.FixtureRequest) -> bool:
    """Tạo lại DB test khi có `--create-db`, hoặc khi DB `--reuse-db` đã mất dữ liệu seed lần chạy trước.

    Args:
        request: FixtureRequest của pytest để đọc cấu hình và trạng thái phiên test.

    Returns:
        True khi phải tạo lại DB test do create-db hoặc DB reuse bị mất seed, ngược lại False.
    """
    if request.config.getvalue("create_db"):
        return True
    return bool(request.config.getvalue("reuse_db")) and reused_test_db_lost_seed()


@pytest.fixture(scope="session")
def django_db_setup(
    django_db_setup: None, django_db_blocker: DjangoDbBlocker, request: pytest.FixtureRequest
) -> Generator[None]:
    """Sau khi dựng DB test, chụp snapshot dữ liệu seed nếu phiên có test transactional.

    Test transactional cuối phiên được nạp lại seed ở đây, trước khi pytest-django trả kết nối về DB thật,
    nên DB `--reuse-db` luôn còn nguyên seed cho lần chạy sau.

    Args:
        django_db_setup: Fixture gốc pytest-django bảo đảm DB test đã sẵn sàng trước khi chụp seed.
        django_db_blocker: Bộ chặn DB của pytest-django, chỉ mở truy cập trong đoạn sao lưu hoặc khôi phục
            seed.
        request: FixtureRequest của pytest để đọc cấu hình và trạng thái phiên test.

    Yields:
        None để nhường quyền chạy test sau khi đã chụp seed; seed được khôi phục ở bước teardown nếu cần.
    """
    config = request.config
    if any(uses_transactional_db(item) for item in request.session.items):
        with django_db_blocker.unblock():
            config.stash[SEED_SNAPSHOT_KEY] = serialize_seed_data()
    yield
    if config.stash.get(SEED_DIRTY_KEY, False):
        with django_db_blocker.unblock():
            restore_seed_data(config.stash[SEED_SNAPSHOT_KEY])
        config.stash[SEED_DIRTY_KEY] = False


@pytest.hookimpl(wrapper=True)
def pytest_runtest_teardown(
    item: pytest.Item, nextitem: pytest.Item | None
) -> Generator[None, object, object]:
    """Nạp lại snapshot seed ngay sau khi test transactional `flush` DB (flush chạy trong teardown).

    Test cuối phiên (`nextitem is None`) để fixture `django_db_setup` nạp lại vì lúc này fixture phiên đã gỡ.

    Args:
        item: Ca kiểm thử pytest hiện tại cần đối chiếu marker và fixture.
        nextitem: Test tiếp theo trong phiên; None khi đây là test cuối và fixture phiên sẽ khôi phục seed.

    Yields:
        Nhường quyền chạy teardown gốc, sau đó khôi phục seed khi còn test tiếp theo.
    """
    config = item.config
    transactional = SEED_SNAPSHOT_KEY in config.stash and uses_transactional_db(item)
    if transactional:
        config.stash[SEED_DIRTY_KEY] = True
    result = yield
    if transactional and nextitem is not None:
        with config.stash[blocking_manager_key].unblock():
            restore_seed_data(config.stash[SEED_SNAPSHOT_KEY])
        config.stash[SEED_DIRTY_KEY] = False
    return result


@pytest.fixture(autouse=True)
def _sync_email(settings: Any) -> None:
    """Gửi email đồng bộ trong test để kiểm tra mail.outbox tức thì.

    Args:
        settings: Fixture settings cho phép thay cấu hình Django trong phạm vi test hiện tại.
    """
    settings.EMAIL_ASYNC = False


@pytest.fixture
def fake_redis(settings: Any) -> FakeRedis:
    """Bật `CacheService` với Redis giả trong bộ nhớ (đếm được số lệnh).

    Args:
        settings: Fixture settings cho phép thay cấu hình Django trong phạm vi test hiện tại.

    Returns:
        FakeRedis trong bộ nhớ đã gắn vào CacheService, có thể đếm số lệnh cache của test.
    """
    fake = FakeRedis()
    settings.REDIS_URL = "redis://fake"
    CacheService.use_client(fake, "redis://fake")
    return fake


@pytest.fixture
def client() -> APIClient:
    """API client không kiểm tra CSRF (test CSRF dùng `csrf_client`).

    Returns:
        APIClient mới không kiểm CSRF để dùng trong các test API thông thường.
    """
    return APIClient()


@pytest.fixture
def csrf_client() -> APIClient:
    """API client có kiểm tra CSRF như trình duyệt thật.

    Returns:
        APIClient mới có enforce_csrf_checks=True để kiểm request như trình duyệt.
    """
    return APIClient(enforce_csrf_checks=True)


@pytest.fixture
def login() -> Callable[..., APIClient]:
    """Đăng nhập qua API thật và trả về client đã có cookie.

    Returns:
        Callable đăng nhập user với mật khẩu và client tùy chọn, trả APIClient đã có cookie.
    """

    def _login(user: User, password: str = DEFAULT_PASSWORD, client: APIClient | None = None) -> APIClient:
        """Đăng nhập tài khoản test qua API và kiểm phản hồi thành công trước khi trả client có cookie.

        Args:
            user: Người dùng cần đọc hoặc cập nhật thông tin.
            password: Mật khẩu dùng để gọi API đăng nhập của tài khoản test. Mặc định DEFAULT_PASSWORD.
            client: APIClient của test; None để helper tạo client mới trước khi đăng nhập.

        Returns:
            APIClient đã đăng nhập thành công, giữ cookie do endpoint xác thực trả về.
        """
        api = client or APIClient()
        response = api.post(
            "/api/v1/system/auth/login", {"identifier": user.email, "password": password}, format="json"
        )
        assert response.status_code == 200, response.content
        return api

    return _login


@pytest.fixture
def user(db: Any) -> User:
    """Người dùng thường.

    Args:
        db: Fixture kích hoạt quyền truy cập DB test cho việc tạo dữ liệu.

    Returns:
        User thường được tạo bởi UserFactory trong DB test.
    """
    return UserFactory()


@pytest.fixture
def staff(db: Any) -> User:
    """Người dùng is_staff, chưa có quyền.

    Args:
        db: Fixture kích hoạt quyền truy cập DB test cho việc tạo dữ liệu.

    Returns:
        User có is_staff nhưng chưa được cấp các quyền nghiệp vụ.
    """
    return StaffFactory()


@pytest.fixture
def superuser(db: Any) -> User:
    """Tạo tài khoản superuser trong cơ sở dữ liệu test.

    Args:
        db: Fixture kích hoạt quyền truy cập DB test cho việc tạo dữ liệu.

    Returns:
        User có quyền superuser trong DB test.
    """
    return SuperuserFactory()


@pytest.fixture
def staff_with(db: Any) -> Callable[..., User]:
    """Tạo staff có các quyền chỉ định.

    Args:
        db: Fixture kích hoạt quyền truy cập DB test cho việc tạo dữ liệu.

    Returns:
        Callable tạo staff mới và gán các mã quyền mà test truyền vào.
    """

    def _make(*codes: str) -> User:
        """Tạo staff và cấp các mã quyền IAM được yêu cầu trong DB test.

        Args:
            *codes: Các mã quyền IAM cần cấp cho tài khoản staff mới của test.

        Returns:
            User staff mới đã được gán các quyền IAM cần cho test.
        """
        member = StaffFactory()
        grant(member, *codes)
        return member

    return _make


@pytest.fixture
def refresh_cookie() -> Callable[[APIClient], str]:
    """Lấy refresh token thô từ cookie jar của client.

    Returns:
        Callable đọc giá trị refresh token thô trong cookie jar của APIClient.
    """

    def _get(api: APIClient) -> str:
        """Đọc refresh token thô từ cookie jar của APIClient đã đăng nhập.

        Args:
            api: APIClient chứa cookie cần đọc.

        Returns:
            Refresh token thô dạng chuỗi, chỉ dùng để kiểm luồng xoay hoặc thu hồi token.
        """
        return str(api.cookies[django_settings.AUTH_REFRESH_COOKIE_NAME].value)

    return _get
