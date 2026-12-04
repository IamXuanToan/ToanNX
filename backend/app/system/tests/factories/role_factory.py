"""Factory vai trò."""

import factory

from app.system.models.role import Role


class RoleFactory(factory.django.DjangoModelFactory):
    """Vai trò tùy chỉnh (không phải vai trò hệ thống)."""

    class Meta:
        """Chỉ định model Role và tùy chọn tạo dữ liệu của factory test."""

        model = Role

    code = factory.Sequence(lambda n: f"ROLE_{n}")
    name = factory.Sequence(lambda n: f"Vai trò {n}")
