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
    """Dừng ngay nếu `DATABASE_URL` không trỏ về PostgreSQL local (xem `backend/.env.local`)."""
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
    """Hasher nhanh cho test (cấu hình thật dùng Argon2, có test riêng)."""
    settings.PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]


@pytest.fixture(autouse=True)
def _isolated_media(settings: Any, tmp_path: Any) -> None:
    """Mỗi test ghi file vào thư mục tạm, không đụng `backend/media` của dev."""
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
    """Tạo lại DB test khi có `--create-db`, hoặc khi DB `--reuse-db` đã mất dữ liệu seed lần chạy trước."""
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
    """Gửi email đồng bộ trong test để kiểm tra mail.outbox tức thì."""
    settings.EMAIL_ASYNC = False


@pytest.fixture
def fake_redis(settings: Any) -> FakeRedis:
    """Bật `CacheService` với Redis giả trong bộ nhớ (đếm được số lệnh)."""
    fake = FakeRedis()
    settings.REDIS_URL = "redis://fake"
    CacheService.use_client(fake, "redis://fake")
    return fake


@pytest.fixture
def client() -> APIClient:
    """API client không kiểm tra CSRF (test CSRF dùng `csrf_client`)."""
    return APIClient()


@pytest.fixture
def csrf_client() -> APIClient:
    """API client có kiểm tra CSRF như trình duyệt thật."""
    return APIClient(enforce_csrf_checks=True)


@pytest.fixture
def login() -> Callable[..., APIClient]:
    """Đăng nhập qua API thật và trả về client đã có cookie."""

    def _login(user: User, password: str = DEFAULT_PASSWORD, client: APIClient | None = None) -> APIClient:
        api = client or APIClient()
        response = api.post(
            "/api/v1/system/auth/login", {"identifier": user.email, "password": password}, format="json"
        )
        assert response.status_code == 200, response.content
        return api

    return _login


@pytest.fixture
def user(db: Any) -> User:
    """Người dùng thường."""
    return UserFactory()


@pytest.fixture
def staff(db: Any) -> User:
    """Người dùng is_staff, chưa có quyền."""
    return StaffFactory()


@pytest.fixture
def superuser(db: Any) -> User:
    """Superuser."""
    return SuperuserFactory()


@pytest.fixture
def staff_with(db: Any) -> Callable[..., User]:
    """Tạo staff có các quyền chỉ định."""

    def _make(*codes: str) -> User:
        member = StaffFactory()
        grant(member, *codes)
        return member

    return _make


@pytest.fixture
def refresh_cookie() -> Callable[[APIClient], str]:
    """Lấy refresh token thô từ cookie jar của client."""

    def _get(api: APIClient) -> str:
        return str(api.cookies[django_settings.AUTH_REFRESH_COOKIE_NAME].value)

    return _get
