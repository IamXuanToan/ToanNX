"""Kiểm các trường sản phẩm/nơi bán trong JSON mà không đổi khóa config legacy."""

import json
import math
import re
from typing import Any, NoReturn

from django.conf import settings

from app.core.exceptions.validation_error import ValidationError
from app.core.utils.url import validate_public_url


def validate_affiliate_config(config: Any) -> dict[str, Any]:
    """Giới hạn kích thước, text, giá và URL trước khi dữ liệu được công khai."""

    def invalid(path: str, message: str) -> NoReturn:
        raise ValidationError(details={"content_config": [f"{path}: {message}"]})

    def value(row: dict[str, Any], key: str) -> Any:
        snake = re.sub(r"(?<!^)(?=[A-Z])", "_", key).lower()
        return row.get(key, row.get(snake))

    def text(row: dict[str, Any], key: str, limit: int, path: str) -> None:
        raw = value(row, key)
        if raw is not None and (not isinstance(raw, str) or len(raw) > limit):
            invalid(path, f"{key} phải là chuỗi tối đa {limit} ký tự.")

    def url(row: dict[str, Any], key: str, path: str, *, image: bool = False) -> None:
        raw = value(row, key)
        if raw in (None, ""):
            return
        if not isinstance(raw, str):
            invalid(path, "URL phải là chuỗi.")
        if (
            image
            and raw.startswith("/")
            and not raw.startswith(("//", "/\\"))
            and not any(ord(char) < 32 for char in raw)
        ):
            return
        validate_public_url(raw, field="content_config")

    if not isinstance(config, dict):
        invalid("config", "Cấu hình phải là object.")
    try:
        size = len(json.dumps(config, ensure_ascii=False, allow_nan=False).encode("utf-8"))
    except (ValueError, TypeError) as exc:
        raise ValidationError(details={"content_config": ["Cấu hình JSON không hợp lệ."]}) from exc
    if size > settings.CUSTOM_PAGE_CONTENT_MAX_BYTES:
        invalid("config", "Cấu hình vượt dung lượng nội dung cho phép.")
    for key, limit in (("items", 1000), ("platforms", 100)):
        rows = config.get(key, [])
        if not isinstance(rows, list) or len(rows) > limit:
            invalid(key, f"Danh sách tối đa {limit} mục.")
        for index, row in enumerate(rows):
            path = f"{key}[{index}]"
            if not isinstance(row, dict):
                invalid(path, "Mỗi mục phải là object.")
            if key == "platforms":
                text(row, "name", 150, path)
                text(row, "code", 64, path)
                text(row, "urlPattern", 500, path)
                color = value(row, "color")
                if color and (not isinstance(color, str) or not re.fullmatch(r"#[0-9A-Fa-f]{6}", color)):
                    invalid(path, "Màu phải có dạng #RRGGBB.")
                url(row, "websiteUrl", path)
                url(row, "iconUrl", path, image=True)
                continue
            for name, length in (("title", 500), ("description", 4000)):
                text(row, name, length, path)
            url(row, "destinationUrl", path)
            url(row, "imageUrl", path, image=True)
            badge = row.get("badge")
            if badge is not None:
                if not isinstance(badge, dict):
                    invalid(path, "Nhãn phải là object.")
                text(badge, "text", 40, path)
            button = value(row, "buttonConfig")
            if button is not None:
                if not isinstance(button, dict):
                    invalid(path, "Cấu hình nút phải là object.")
                text(button, "label", 100, path)
            price = value(row, "priceConfig")
            if price is not None:
                if not isinstance(price, dict):
                    invalid(path, "Cấu hình giá phải là object.")
                for field in ("amount", "originalAmount"):
                    amount = value(price, field)
                    if amount is not None and (
                        isinstance(amount, bool)
                        or not isinstance(amount, int | float)
                        or not math.isfinite(amount)
                        or amount < 0
                        or amount > 2**53 - 1
                    ):
                        invalid(path, "Giá phải là số hữu hạn, không âm và trong khoảng an toàn.")
    return config
