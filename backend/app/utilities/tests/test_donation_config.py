"""Kiểm cấu hình Donate và tiền tố chuyển khoản tùy chọn."""

import pytest

from app.core.exceptions.validation_error import ValidationError
from app.utilities.utils.donation_memo import strip_donation_prefix
from app.utilities.validators.donation_config_validator import validate_donation_config


@pytest.mark.parametrize(
    ("prefix", "content", "expected"),
    [
        ("", "donate hello", "donate hello"),
        ("Cafe", "CAFE hello", "hello"),
        ("Cafe", "Cafeteria hello", "Cafeteria hello"),
        ("Ủng hộ", "Ung ho chuc vui", "chuc vui"),
        ("[a-z]+", "[a-z]+ hello", "hello"),
        ("[a-z]+", "aaaa hello", "aaaa hello"),
    ],
)
def test_strip_custom_prefix(prefix: str, content: str, expected: str) -> None:
    """Tiền tố tùy chọn là văn bản, hỗ trợ bản không dấu và cho phép bỏ trống.

    Args:
        prefix: Tiền tố do chủ trang đặt.
        content: Nội dung ngân hàng gửi đến.
        expected: Lời nhắn còn lại mong đợi.
    """
    assert strip_donation_prefix(content, {"transferNotePrefix": prefix}) == expected


def test_legacy_prefix() -> None:
    """Trang cũ vẫn loại bỏ tiền tố mặc định và giữ nguyên từ khác."""
    assert strip_donation_prefix("donate hello", {}) == "hello"
    assert strip_donation_prefix("donated hello", {}) == "donated hello"


@pytest.mark.parametrize(
    "config",
    [
        {"transferNotePrefix": None},
        {"transferNotePrefix": "a" * 31},
        {"defaultTransferNote": 123},
        {"textOverrides": {"scanToPay": []}},
    ],
)
def test_invalid_config(config: dict) -> None:
    """Chặn kiểu dữ liệu có thể làm hỏng renderer.

    Args:
        config: Cấu hình sai kiểu hoặc quá giới hạn.
    """
    with pytest.raises(ValidationError):
        validate_donation_config(config)


def test_empty_prefix_persisted() -> None:
    """Không tự áp lại donate khi người dùng đã xóa tiền tố."""
    assert validate_donation_config({"transferNotePrefix": ""}) == {"transferNotePrefix": ""}
