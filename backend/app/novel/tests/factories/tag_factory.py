"""Factory tạo dữ liệu Tag."""

import factory

from app.novel.models.tag import Tag


class TagFactory(factory.django.DjangoModelFactory):
    """Factory tạo thẻ tiểu thuyết."""

    class Meta:
        """Chỉ định model Tag và tùy chọn tạo dữ liệu của factory test."""

        model = Tag

    name = factory.Sequence(lambda n: f"Thẻ {n}")
    slug = factory.Sequence(lambda n: f"the-{n}")
