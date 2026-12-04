"""Factory người dùng thường."""

from typing import Any, cast

import factory

from app.system.models.user import User

DEFAULT_PASSWORD = "Str0ng-Passw0rd!"


class UserFactory(factory.django.DjangoModelFactory):
    """Người dùng thường, mật khẩu mặc định `DEFAULT_PASSWORD`."""

    class Meta:
        """Chỉ định model User và tùy chọn tạo dữ liệu của factory test."""

        model = User
        skip_postgeneration_save = True

    email = factory.Sequence(lambda n: f"user{n}@toannx.test")
    username = factory.Sequence(lambda n: f"user_{n}")
    full_name = "Test User"
    is_active = True

    @factory.post_generation
    def password(self, create: bool, extracted: str | None, **kwargs: Any) -> None:
        """Đặt mật khẩu đã băm.

        Args:
            create: Cờ factory đang tạo và lưu bản ghi thay vì chỉ build đối tượng.
            extracted: Mật khẩu được truyền riêng cho factory; None để dùng DEFAULT_PASSWORD.
            **kwargs: Tham số theo tên chuyển tiếp cho hàm được bọc hoặc lớp cha.
        """
        user = cast(User, self)
        user.set_password(extracted or DEFAULT_PASSWORD)
        if create:
            user.save(update_fields=["password"])
