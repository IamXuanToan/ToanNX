"""Factory tạo dữ liệu superuser."""

from app.system.tests.factories.user_factory import UserFactory


class SuperuserFactory(UserFactory):
    """Factory tạo người dùng có is_staff=True và is_superuser=True."""

    is_staff = True
    is_superuser = True
