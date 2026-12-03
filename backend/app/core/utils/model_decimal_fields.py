"""Kiểm precision snapshot Decimal theo model trước khi ghi DB, dùng chung giữa các module."""

from collections.abc import Mapping
from typing import Any

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import DecimalField, Model

from app.core.constants.error_codes import ErrorCode
from app.core.constants.validation_details import VALIDATION_FIELD_CODES_KEY
from app.core.exceptions.validation_error import ValidationError


def validate_model_decimal_fields(
    model: type[Model], fields: dict[str, Any], *, field_aliases: Mapping[str, str] | None = None
) -> dict[str, Any]:
    """Kiểm các DecimalField có trong snapshot đã tính, không chuyển đổi hay ghi DB.

    Args:
        model: Model đích, lấy validator trực tiếp từ metadata hiện tại.
        fields: Snapshot chứa Decimal đã chuẩn hóa; field không phải Decimal được giữ nguyên.
        field_aliases: Ánh xạ field tính ra về ô nhập tương ứng khi trả lỗi cho client.

    Returns:
        Chính dict đầu vào khi mọi số đều nằm trong precision của cột đích.

    Raises:
        ValidationError: Một Decimal vượt precision hoặc validator của field đích.
    """
    decimal_fields = {
        field.name: field for field in model._meta.concrete_fields if isinstance(field, DecimalField)
    }
    for name, value in fields.items():
        field = decimal_fields.get(name)
        if field is None:
            continue
        try:
            field.run_validators(value)
        except DjangoValidationError as exc:
            target = (field_aliases or {}).get(name, name)
            raise ValidationError(
                details={
                    target: exc.messages,
                    VALIDATION_FIELD_CODES_KEY: {target: ErrorCode.DECIMAL_PRECISION_EXCEEDED},
                }
            ) from exc
    return fields
