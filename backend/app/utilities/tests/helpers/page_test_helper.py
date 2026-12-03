"""Helper cho kiểm thử trang tùy chỉnh (module Tiện ích)."""

from typing import Any

from app.utilities.models.page_path import PagePath
from app.utilities.services.qr_code_service import QrCodeService


def make_doc(*nodes: dict[str, Any]) -> dict[str, Any]:
    """Tạo cấu trúc document Tiptap hợp lệ.

    Args:
        *nodes: Các node con cần ghép vào document Tiptap theo thứ tự.

    Returns:
        Document Tiptap có type doc và danh sách content chứa các node đã truyền vào.
    """
    return {"type": "doc", "content": list(nodes)}


def make_paragraph(text: str) -> dict[str, Any]:
    """Tạo paragraph node Tiptap.

    Args:
        text: Nội dung văn bản cần xử lý.

    Returns:
        Node paragraph chứa một node text từ chuỗi đầu vào.
    """
    return {"type": "paragraph", "content": [{"type": "text", "text": text}]}


def get_seeded_path(segment: str) -> PagePath:
    """Lấy PagePath đã seed sẵn.

    Args:
        segment: Đoạn đường dẫn giữa của URL trang tùy chỉnh.

    Returns:
        PagePath đã seed có segment tương ứng; ORM phát sinh lỗi nếu không tồn tại.
    """
    return PagePath.objects.get(segment=segment)


def create_qr_image(owner: Any) -> str:
    """Tạo mã QR để lấy ID ảnh attachment cho kiểm thử chèn ảnh vào trang.

    Args:
        owner: Người sở hữu dữ liệu hoặc cấu hình đang được xử lý.

    Returns:
        UUID dạng chuỗi của ảnh Attachment được QrCodeService tạo cho mã QR test.
    """
    qr = QrCodeService().create(
        owner,
        {
            "name": "QR Trang",
            "qr_type": "TEXT",
            "content": {"text": "hello"},
            "design": {"size": 128, "margin": 2, "error_correction": "M"},
        },
    )
    return str(qr.image_id)
