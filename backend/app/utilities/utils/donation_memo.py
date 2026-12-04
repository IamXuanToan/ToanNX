"""Tách lời nhắn khỏi tiền tố chuyển khoản được chủ trang cấu hình."""

import re
import unicodedata
from typing import Any


def strip_donation_prefix(content: str, config: dict[str, Any]) -> str:
    """Bỏ đúng tiền tố ở đầu lời nhắn, hỗ trợ dạng không dấu trên QR.

    Args:
        content: Nội dung giao dịch ngân hàng gửi đến.
        config: Cấu hình trang; thiếu khóa mới thì giữ các tiền tố tương thích cũ.

    Returns:
        Lời nhắn giữ nguyên nội dung còn lại; tiền tố rỗng không loại bỏ chữ nào.
    """
    if "transferNotePrefix" not in config:
        prefixes = ["donate", "ủng hộ", "ung ho"]
    else:
        prefix = config.get("transferNotePrefix")
        if not isinstance(prefix, str) or not prefix.strip():
            return content.strip()
        prefix = prefix.strip()
        ascii_prefix = "".join(
            char
            for char in unicodedata.normalize("NFD", prefix.replace("đ", "d").replace("Đ", "D"))
            if not unicodedata.combining(char)
        )
        ascii_prefix = re.sub(r"[^a-zA-Z0-9 ]", " ", ascii_prefix)
        ascii_prefix = re.sub(r"\s+", " ", ascii_prefix).strip()[:30]
        prefixes = [prefix, ascii_prefix]
    for prefix in prefixes:
        if not prefix:
            continue
        # Escape toàn bộ tiền tố do người dùng đặt, tránh diễn giải như biểu thức chính quy.
        pattern = rf"^{re.escape(prefix)}(?:\s+|$)"
        result, count = re.subn(pattern, "", content.strip(), count=1, flags=re.IGNORECASE)
        if count:
            return result.strip()
    return content.strip()
