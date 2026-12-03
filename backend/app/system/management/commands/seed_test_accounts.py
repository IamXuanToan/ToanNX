"""Lệnh `python manage.py seed_test_accounts`: tạo bộ tài khoản mẫu theo từng vai trò để kiểm thử phân quyền.

Chỉ chạy khi `DEBUG=True`. Tạo lại được nhiều lần (idempotent).
"""

from typing import Any

from django.conf import settings
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError, CommandParser

from app.system.services.account_seed_service import AccountSeedService

_DEFAULT_PASSWORD = "Toannx@123"  # noqa: S105 - mật khẩu seed local, chặn khi DEBUG=False.

_TEST_ACCOUNTS: list[dict[str, Any]] = [
    {
        "email": "admin@toannx.local",
        "username": "admin_test",
        "full_name": "Quản trị viên (ADMIN)",
        "is_staff": True,
        "roles": ["ADMIN"],
    },
    {
        "email": "finance.manager@toannx.local",
        "username": "fin_manager",
        "full_name": "Quản lý Tài chính (FINANCE_MANAGER)",
        "is_staff": True,
        "roles": ["FINANCE_MANAGER"],
    },
    {
        "email": "finance.viewer@toannx.local",
        "username": "fin_viewer",
        "full_name": "Chỉ xem Tài chính (FINANCE_VIEWER)",
        "is_staff": True,
        "roles": ["FINANCE_VIEWER"],
    },
    {
        "email": "finance.member@toannx.local",
        "username": "fin_member",
        "full_name": "Thành viên Tài chính (FINANCE_MEMBER)",
        "is_staff": False,
        "roles": ["FINANCE_MEMBER"],
    },
    {
        "email": "portal.member@toannx.local",
        "username": "portal_member",
        "full_name": "Thành viên Portal (WORKSPACE + FINANCE + UTILITIES + SYSTEM)",
        "is_staff": False,
        "roles": ["WORKSPACE_MEMBER", "FINANCE_MEMBER", "UTILITIES_MEMBER", "SYSTEM_MEMBER"],
    },
]


class Command(BaseCommand):
    """Tạo bộ tài khoản mẫu theo vai trò để kiểm thử phân quyền Admin và Client Portal."""

    help = "Chuẩn hóa vai trò và tạo bộ tài khoản mẫu theo vai trò (chỉ chạy khi DEBUG=True)."

    def __init__(self, *args: Any, **kwargs: Any) -> None:
        """Khai báo service seed một lần cho vòng đời lệnh.

        Args:
            *args: Tham số vị trí chuyển cho BaseCommand.
            **kwargs: Cấu hình stdout, stderr và màu của BaseCommand.
        """
        super().__init__(*args, **kwargs)
        self.account_seed_service = AccountSeedService()

    def add_arguments(self, parser: CommandParser) -> None:
        """Tham số mật khẩu chung cho các tài khoản mẫu.

        Args:
            parser: Parser Django nhận tùy chọn --password.
        """
        parser.add_argument("--password", default=_DEFAULT_PASSWORD, help="Mật khẩu chung cho tài khoản mẫu.")

    def handle(self, *args: Any, **options: Any) -> None:
        """Đồng bộ vai trò, tạo tài khoản mẫu và seed tài chính, không in mật khẩu ra đầu ra.

        Args:
            *args: Tham số vị trí của Django, không dùng.
            **options: Tùy chọn lệnh; password là mật khẩu chung cho tài khoản mẫu.

        Raises:
            CommandError: Môi trường không bật DEBUG nên không được seed tài khoản mẫu.
        """
        if not settings.DEBUG:
            raise CommandError("seed_test_accounts chỉ được phép chạy khi DEBUG=True.")

        password = options["password"]
        call_command("sync_iam", stdout=self.stdout)
        call_command("seed_roles", stdout=self.stdout)

        for spec in _TEST_ACCOUNTS:
            user, created = self.account_seed_service.ensure_user_with_roles(
                email=spec["email"],
                username=spec["username"],
                password=password,
                full_name=spec["full_name"],
                is_staff=spec["is_staff"],
                role_codes=spec["roles"],
            )
            action = "Tạo mới" if created else "Cập nhật"
            roles_label = ", ".join(spec["roles"])
            self.stdout.write(f"✓ {action}: {user.email} | is_staff={user.is_staff} | {roles_label}")

        call_command("seed_finance", email="finance.member@toannx.local", stdout=self.stdout)
        self.stdout.write(self.style.SUCCESS("Hoàn tất seed tài khoản mẫu."))
