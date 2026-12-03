"""Kiểm số đếm, chi tiết vai trò và giới hạn query với quan hệ đã xóa mềm."""

from typing import Any

import pytest
from django.utils import timezone

from app.system.models.permission import Permission
from app.system.models.role import Role
from app.system.models.role_permission import RolePermission
from app.system.models.user import User
from app.system.models.user_role import UserRole
from app.system.repositories.role_repository import RoleRepository
from app.system.serializers.responses.role_detail_response_serializer import RoleDetailResponseSerializer
from app.system.tests.factories.role_factory import RoleFactory
from app.system.tests.factories.user_factory import UserFactory

pytestmark = pytest.mark.django_db


@pytest.fixture
def role_relations() -> tuple[Role, Permission]:
    """Dựng vai trò có cả quan hệ sống, quyền tắt và các dạng xóa mềm.

    Returns:
        Vai trò và quyền còn hiệu lực duy nhất để đối chiếu chi tiết.
    """
    role = RoleFactory()
    permissions = list(Permission.objects.filter(is_active=True).order_by("code")[:4])
    assert len(permissions) == 4
    links = [RolePermission.objects.create(role=role, permission=item) for item in permissions]
    now = timezone.now()
    Permission.objects.filter(pk=permissions[1].pk).update(is_active=False)
    Permission.objects.filter(pk=permissions[2].pk).update(deleted_at=now)
    RolePermission.objects.filter(pk=links[3].pk).update(deleted_at=now)
    users = UserFactory.create_batch(3)
    user_links = [UserRole.objects.create(role=role, user=user) for user in users]
    User.objects.filter(pk=users[1].pk).update(deleted_at=now, is_active=False)
    UserRole.objects.filter(pk=user_links[2].pk).update(deleted_at=now)
    return role, permissions[0]


def test_role_counts_ignore_deleted_relations(role_relations: tuple[Role, Permission]) -> None:
    """Đếm quyền còn gán (kể cả quyền tắt), bỏ quyền/user/quan hệ đã xóa mềm."""
    role = RoleRepository().get_by_id(role_relations[0].pk)
    assert role.permission_count == 2
    assert role.user_count == 1


def test_role_detail_only_exposes_live_active_permission(role_relations: tuple[Role, Permission]) -> None:
    """Chi tiết không đưa quyền đã xóa, quyền tắt hoặc quyền qua quan hệ đã xóa vào form."""
    role = RoleRepository().get_detail(role_relations[0].pk)
    permissions = RoleDetailResponseSerializer(role).data["permissions"]
    assert [item["id"] for item in permissions] == [str(role_relations[1].pk)]


def test_role_detail_serialization_uses_two_queries(
    role_relations: tuple[Role, Permission], django_assert_num_queries: Any
) -> None:
    """Đọc vai trò một lần và prefetch quan hệ kèm permission bằng một query, không N+1."""
    with django_assert_num_queries(2):
        role = RoleRepository().get_detail(role_relations[0].pk)
        assert RoleDetailResponseSerializer(role).data["permissions"]


def test_profile_role_list_ignores_deleted_assignment(role_relations: tuple[Role, Permission]) -> None:
    """Hồ sơ không hiển thị vai trò qua liên kết gán đã xóa mềm."""
    user_id = (
        UserRole.objects.filter(role=role_relations[0], deleted_at__isnull=False)
        .values_list("user_id", flat=True)
        .get()
    )
    assert RoleRepository().list_for_user(user_id) == []
