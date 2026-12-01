"""Kiểm các trường sản phẩm/nơi bán trong JSON mà không đổi khóa config legacy."""

import json
import math
import re
from typing import Any, NoReturn

from django.conf import settings

from app.core.exceptions.validation_error import ValidationError
from app.core.utils.url import validate_public_url
from app.utilities.constants.page_badge_effect import PageBadgeEffect


def validate_affiliate_config(config: Any) -> dict[str, Any]:
    """Giới hạn kích thước, text, giá và URL trước khi dữ liệu được công khai.

    Args:
        config: Object JSON cấu hình sản phẩm và nơi bán chưa được kiểm tra.

    Returns:
        Cấu hình gốc đã đạt kiểm tra, giữ nguyên khóa camelCase hoặc snake_case.

    Raises:
        ValidationError: Sai cấu trúc, vượt giới hạn hoặc có giá trị/URL không hợp lệ.
    """

    def invalid(path: str, message: str) -> NoReturn:
        """Dừng kiểm tra và gắn lỗi vào vị trí cấu hình đang xét.

        Args:
            path: Đường dẫn trường hoặc phần tử sai trong cấu hình.
            message: Nội dung lỗi để người dùng sửa dữ liệu.

        Raises:
            ValidationError: Luôn phát sinh với chi tiết thuộc content_config.
        """
        raise ValidationError(details={"content_config": [f"{path}: {message}"]})

    def value(row: dict[str, Any], key: str) -> Any:
        """Đọc khóa camelCase, dự phòng sang khóa snake_case của dữ liệu cũ.

        Args:
            row: Object JSON chứa trường cần đọc.
            key: Tên trường camelCase được ưu tiên.

        Returns:
            Giá trị trường hoặc None khi cả hai cách viết đều không tồn tại.
        """
        snake = re.sub(r"(?<!^)(?=[A-Z])", "_", key).lower()
        return row.get(key, row.get(snake))

    def text(row: dict[str, Any], key: str, limit: int, path: str) -> None:
        """Kiểm kiểu và độ dài trường văn bản nếu có khai báo.

        Args:
            row: Object JSON chứa trường cần kiểm.
            key: Tên trường văn bản theo camelCase.
            limit: Số ký tự tối đa được chấp nhận.
            path: Vị trí dùng để gắn lỗi cấu hình.

        Raises:
            ValidationError: Giá trị khác None nhưng sai kiểu hoặc quá dài.
        """
        raw = value(row, key)
        if raw is not None and (not isinstance(raw, str) or len(raw) > limit):
            invalid(path, f"{key} phải là chuỗi tối đa {limit} ký tự.")

    def url(row: dict[str, Any], key: str, path: str, *, image: bool = False) -> None:
        """Kiểm URL công khai, chỉ cho ảnh dùng đường dẫn tương đối an toàn.

        Args:
            row: Object JSON chứa URL cần kiểm.
            key: Tên trường URL theo camelCase.
            path: Vị trí dùng để gắn lỗi cấu hình.
            image: Mặc định False; True cho phép đường dẫn ảnh cùng origin.

        Raises:
            ValidationError: Sai kiểu URL hoặc URL không được phép công khai.
        """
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
                effect = value(badge, "effect")
                if effect is not None and (not isinstance(effect, str) or effect not in PageBadgeEffect):
                    invalid(path, "Hiệu ứng nhãn không hợp lệ.")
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
