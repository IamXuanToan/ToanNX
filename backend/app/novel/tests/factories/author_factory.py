"""Factory tạo dữ liệu Author."""

import factory

from app.novel.models.author import Author


class AuthorFactory(factory.django.DjangoModelFactory):
    """Factory tạo tác giả tiểu thuyết."""

    class Meta:
        """Chỉ định model Author và tùy chọn tạo dữ liệu của factory test."""

        model = Author

    name = factory.Sequence(lambda n: f"Tác Giả {n}")
    slug = factory.Sequence(lambda n: f"tac-gia-{n}")
    bio = "Tiểu sử tác giả mẫu..."
