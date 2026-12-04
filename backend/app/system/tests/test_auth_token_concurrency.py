"""Token đổi mật khẩu/lời mời chỉ được hoàn tất một lần khi hai request đến đồng thời."""

from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from typing import Any
from unittest.mock import patch

import pytest
from django.contrib.auth.tokens import default_token_generator
from django.db import close_old_connections, connections
from django.test import RequestFactory
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode

from app.core.exceptions.validation_error import ValidationError
from app.system.models.auth_session import AuthSession
from app.system.services.password_reset_service import PasswordResetService
from app.system.services.user_invitation_service import UserInvitationService
from app.system.tests.factories.user_factory import UserFactory

pytestmark = pytest.mark.django_db(transaction=True)


@pytest.mark.parametrize("flow", ["password_reset", "invitation"])
def test_one_time_auth_token_cannot_be_consumed_twice(flow: str) -> None:
    """Hai worker dùng cùng token chỉ có một thành công, token còn lại bị từ chối."""
    user = UserFactory()
    if flow == "invitation":
        user.set_unusable_password()
        user.save(update_fields=["password"])
        token = UserInvitationService().generate_token(user)
    else:
        token = default_token_generator.make_token(user)
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    barrier = Barrier(2)
    passwords = ["First-Reset-Only-2026!", "Second-Reset-Only-2026!"]
    service_class: Any = UserInvitationService if flow == "invitation" else PasswordResetService
    method = "validate_invitation_token" if flow == "invitation" else "validate_reset_token"
    original = getattr(service_class, method)

    def validate_at_the_same_time(service: Any, *args: Any, **kwargs: Any) -> Any:
        """Đồng bộ ngay trước validate để hai request tranh cùng token.

        Args:
            service: Instance service của từng worker.
            *args: Token và UID theo từng luồng.
            **kwargs: Tùy chọn validate của service.

        Returns:
            User hợp lệ của phương thức gốc.
        """
        barrier.wait(timeout=10)
        return original(service, *args, **kwargs)

    def consume(index: int) -> str:
        """Dùng token trong kết nối DB riêng và dọn kết nối sau mỗi worker.

        Args:
            index: Chỉ số mật khẩu để phân biệt request thắng.

        Returns:
            success hoặc rejected theo kết quả xử lý token.
        """
        close_old_connections()
        try:
            service = service_class()
            try:
                if flow == "invitation":
                    service.accept_invitation(
                        token=token,
                        full_name="Người dùng kiểm thử",
                        username=None,
                        password=passwords[index],
                        request=RequestFactory().post("/test-invitation"),
                    )
                else:
                    service.confirm_password_reset(uid, token, passwords[index])
            except ValidationError:
                return "rejected"
            return "success"
        finally:
            connections.close_all()

    with (
        patch.object(service_class, method, validate_at_the_same_time),
        ThreadPoolExecutor(max_workers=2) as executor,
    ):
        results = list(executor.map(consume, range(2)))
    assert sorted(results) == ["rejected", "success"]
    user.refresh_from_db()
    winner = results.index("success")
    assert user.check_password(passwords[winner])
    if flow == "invitation":
        assert AuthSession.objects.filter(user=user, revoked_at__isnull=True).count() == 1
