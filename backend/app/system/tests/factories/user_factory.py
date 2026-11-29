"""Factory người dùng thường."""

from typing import Any, cast

import factory

from app.system.models.user import User

DEFAULT_PASSWORD = "Str0ng-Passw0rd!"


class UserFactory(factory.django.DjangoModelFactory):
    """Người dùng thường, mật khẩu mặc định `DEFAULT_PASSWORD`."""

    class Meta:
        model = User
        skip_postgeneration_save = True

    email = factory.Sequence(lambda n: f"user{n}@toannx.test")
    username = factory.Sequence(lambda n: f"user_{n}")
    full_name = "Test User"
    is_active = True

    @factory.post_generation
    def password(self, create: bool, extracted: str | None, **kwargs: Any) -> None:
        """Đặt mật khẩu đã băm."""
        user = cast(User, self)
        user.set_password(extracted or DEFAULT_PASSWORD)
        if create:
            user.save(update_fields=["password"])
