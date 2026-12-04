"""Kiểm seed mẫu chạy lặp lại, audit và không ghi đè dữ liệu của chủ sở hữu khác."""

from typing import Any

import pytest
from django.core.management import call_command
from django.core.management.base import CommandError

from app.core.exceptions.conflict_error import ConflictError
from app.finance.models.classification_rule import ClassificationRule
from app.finance.models.income import Income
from app.finance.models.platform import Platform
from app.finance.services.finance_seed_service import FinanceSeedService
from app.system.tests.factories.user_factory import UserFactory
from app.utilities.models.donation_transaction import DonationTransaction
from app.utilities.models.page import Page
from app.utilities.models.short_link import ShortLink
from app.utilities.repositories.page_path_repository import PagePathRepository
from app.utilities.repositories.page_repository import PageRepository
from app.utilities.services.donation_seed_service import DonationSeedService
from app.utilities.services.page_seed_service import PageSeedService
from app.utilities.services.short_link_seed_service import ShortLinkSeedService

pytestmark = pytest.mark.django_db


@pytest.mark.parametrize(
    ("service_class", "method", "model"),
    [
        (ShortLinkSeedService, "seed_sample_links", ShortLink),
        (PageSeedService, "seed_sample_pages", Page),
        (DonationSeedService, "seed_sample_donations", DonationTransaction),
        (FinanceSeedService, "seed_sample_finance", Income),
    ],
)
def test_seed_is_idempotent_and_records_actor(service_class: Any, method: str, model: Any) -> None:
    """Mỗi lần chạy giữ ID cũ và gán audit theo đúng tài khoản được chỉ định."""
    owner = UserFactory()
    seed = getattr(service_class(), method)
    assert seed(owner.email)
    rows = model.objects.alive().filter(owner=owner)
    original_ids = set(rows.values_list("pk", flat=True))
    assert original_ids
    assert seed(owner.email)
    assert set(rows.values_list("pk", flat=True)) == original_ids
    assert not rows.exclude(created_by=owner, updated_by=owner).exists()


def test_page_seed_never_transfers_existing_pages_to_another_owner() -> None:
    """Trùng URL mẫu của chủ khác phải lỗi và hoàn tác, không đổi owner của trang."""
    owner, other = UserFactory(), UserFactory()
    service = PageSeedService()
    service.seed_sample_pages(owner.email)
    original = dict(Page.objects.alive().values_list("pk", "owner_id"))
    with pytest.raises(ConflictError):
        service.seed_sample_pages(other.email)
    assert dict(Page.objects.alive().values_list("pk", "owner_id")) == original
    assert not Page.objects.alive().filter(owner=other).exists()


def test_finance_seed_reuses_shared_catalogs_for_a_second_owner() -> None:
    """Thu nhập giữ owner riêng trong khi nền tảng và quy tắc dùng lại danh mục chung."""
    owner, other = UserFactory(), UserFactory()
    service = FinanceSeedService()
    service.seed_sample_finance(owner.email)
    platform_ids = set(Platform.objects.alive().values_list("pk", flat=True))
    rule_ids = set(ClassificationRule.objects.alive().values_list("pk", flat=True))
    service.seed_sample_finance(other.email)
    assert set(Platform.objects.alive().values_list("pk", flat=True)) == platform_ids
    assert set(ClassificationRule.objects.alive().values_list("pk", flat=True)) == rule_ids
    assert Income.objects.alive().filter(owner=owner).exists()
    assert Income.objects.alive().filter(owner=other).exists()


def test_donation_seed_never_transfers_existing_transactions() -> None:
    """SePay ID mẫu trùng không được dùng để đổi owner hoặc trang của giao dịch cũ."""
    owner, other = UserFactory(), UserFactory()
    service = DonationSeedService()
    service.seed_sample_donations(owner.email)
    original = list(DonationTransaction.objects.order_by("pk").values_list("pk", "owner_id", "page_id"))
    path = PagePathRepository().find_by_segment("p")
    PageRepository().create(
        actor=other,
        owner=other,
        path=path,
        slug="other-donation-seed",
        title="Trang riêng của người khác",
        page_type=Page.PageType.DONATION,
    )
    with pytest.raises(ConflictError):
        service.seed_sample_donations(other.email)
    assert (
        list(DonationTransaction.objects.order_by("pk").values_list("pk", "owner_id", "page_id")) == original
    )


@pytest.mark.parametrize("command", ["seed_short_links", "seed_pages", "seed_donations", "seed_finance"])
def test_sample_seed_commands_require_debug(command: str, settings: Any) -> None:
    """Lệnh seed vẫn từ chối môi trường production trước mọi thao tác tạo dữ liệu."""
    settings.DEBUG = False
    with pytest.raises(CommandError, match="DEBUG=True"):
        call_command(command)
