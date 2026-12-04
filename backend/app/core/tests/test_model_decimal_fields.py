"""Kiểm validator snapshot Decimal theo metadata, không ghi DB."""

from decimal import Decimal
from typing import Any

import pytest

from app.core.constants.error_codes import ErrorCode
from app.core.constants.validation_details import VALIDATION_FIELD_CODES_KEY
from app.core.exceptions.validation_error import ValidationError
from app.core.utils.model_decimal_fields import validate_model_decimal_fields
from app.workspace.models.asset import Asset
from app.workspace.models.asset_warranty_claim import AssetWarrantyClaim
from app.workspace.models.subscription import Subscription
from app.workspace.models.subscription_payment import SubscriptionPayment


@pytest.mark.parametrize(
    ("model", "field", "input_field"),
    [
        (Asset, "purchase_price_vnd", "purchase_price"),
        (Subscription, "amount_vnd", "amount"),
        (SubscriptionPayment, "amount_vnd", "amount"),
        (AssetWarrantyClaim, "cost_vnd", "cost"),
    ],
)
def test_converted_amount_uses_target_precision(model: Any, field: str, input_field: str) -> None:
    """Số quy đổi vượt 18 chữ số được báo về đúng ô nhập của từng model đích.

    Args:
        model: Model chứa số quy đổi.
        field: Field Decimal đích trong DB.
        input_field: Field nhập liệu cần nhận lỗi.
    """
    with pytest.raises(ValidationError) as error:
        validate_model_decimal_fields(
            model, {field: Decimal("1000000000000000000")}, field_aliases={field: input_field}
        )
    assert input_field in error.value.details
    assert error.value.code == ErrorCode.VALIDATION_ERROR
    assert (
        error.value.details[VALIDATION_FIELD_CODES_KEY][input_field] == ErrorCode.DECIMAL_PRECISION_EXCEEDED
    )


def test_valid_snapshot_preserves_decimal_and_transient_fields() -> None:
    """Giữ chính dict và Decimal, không biến validation precision thành thay đổi payload."""
    data = {
        "amount": Decimal("9999999999999999.99"),
        "amount_vnd": Decimal("999999999999999999"),
        "temporary": "QA",
    }
    assert validate_model_decimal_fields(Subscription, data) is data
    assert data["amount"] == Decimal("9999999999999999.99") and data["temporary"] == "QA"


@pytest.mark.parametrize("value", [Decimal("NaN"), Decimal("Infinity")])
def test_non_finite_decimal_is_rejected(value: Decimal) -> None:
    """Snapshot không hữu hạn bị chặn trước DB.

    Args:
        value: Decimal NaN hoặc vô cực cần kiểm từ chối.
    """
    with pytest.raises(ValidationError):
        validate_model_decimal_fields(Asset, {"purchase_price": value})
