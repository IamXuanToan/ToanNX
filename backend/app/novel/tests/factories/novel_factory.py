"""Factory tạo dữ liệu Novel."""

import factory

from app.novel.models.novel import Novel
from app.novel.tests.factories.author_factory import AuthorFactory
from app.system.tests.factories.user_factory import UserFactory


class NovelFactory(factory.django.DjangoModelFactory):
    """Factory tạo truyện tiểu thuyết."""

    class Meta:
        """Chỉ định model Novel và tùy chọn tạo dữ liệu của factory test."""

        model = Novel

    title = factory.Sequence(lambda n: f"Tiểu Thuyết {n}")
    slug = factory.Sequence(lambda n: f"tieu-thuyet-{n}")
    description = "Mô tả truyện tiểu thuyết..."
    status = "ONGOING"
    author = factory.SubFactory(AuthorFactory)
    owner = factory.SubFactory(UserFactory)
