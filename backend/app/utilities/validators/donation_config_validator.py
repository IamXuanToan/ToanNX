"""Kiểm cấu hình lời nhắn và chữ hiển thị của trang Donate."""

from typing import Any

from app.core.exceptions.validation_error import ValidationError


def validate_donation_config(config: dict[str, Any]) -> dict[str, Any]:
    """Kiểm các trường tùy chỉnh mới, giữ nguyên dữ liệu mẫu cũ.

    Args:
        config: Nội dung JSON đã được kiểm kiểu object bởi serializer.

    Returns:
        Cấu hình gốc sau khi kiểm tra, không tự điền tiền tố khi người dùng bỏ trống.

    Raises:
        ValidationError: Trường mới sai kiểu hoặc vượt giới hạn.
    """
    for key, limit in (("transferNotePrefix", 30), ("defaultTransferNote", 60)):
        if key in config and (not isinstance(config[key], str) or len(config[key]) > limit):
            raise ValidationError(details={"content_config": [f"{key}: tối đa {limit} ký tự."]})
    if "textOverrides" in config:
        texts = config["textOverrides"]
        if (
            not isinstance(texts, dict)
            or len(texts) > 30
            or any(not isinstance(value, str) or len(value) > 1000 for value in texts.values())
        ):
            raise ValidationError(
                details={"content_config": ["textOverrides: các đoạn chữ tối đa 1000 ký tự."]}
            )
    return config
