"""Kiểm tài liệu Tiptap JSON của trang: chỉ node/mark/attr trong danh sách cho phép.

Sai thì 400 kèm vị trí node (`content.0.content.2`). Trả về tài liệu đã chuẩn hóa cùng tập id ảnh Thư viện và
link rút gọn để service kiểm quyền sở hữu (phải thuộc **chủ trang**).

Mã QR không phải node riêng: chèn mã QR là chèn node `image` có `attachmentId` của ảnh mã QR.
"""

import json
from dataclasses import dataclass, field
from typing import Any, NoReturn
from urllib.parse import urlsplit
from uuid import UUID

from django.conf import settings

from app.core.exceptions.validation_error import ValidationError

_LINK_SCHEMES = frozenset({"http", "https", "mailto", "tel"})
_YOUTUBE_HOSTS = frozenset(
    {
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "youtu.be",
        "www.youtube-nocookie.com",
        "youtube-nocookie.com",
    }
)
_ALIGN = frozenset({"left", "center", "right", "justify"})
_IMAGE_ALIGN = frozenset({"left", "center", "right", "full"})
_TONES = frozenset({"info", "success", "warning", "danger"})
_SOCIAL = frozenset(
    {"facebook", "instagram", "tiktok", "youtube", "x", "linkedin", "github", "zalo", "email", "website"}
)
_HEX = frozenset("0123456789abcdefABCDEF")
MAX_DEPTH = 20
MAX_TABLE_COLUMNS = 20
MAX_TABLE_ROWS = 100
MAX_TEXT_LENGTH = 10_000

# node → (attr được phép, có `content` con hay không)
_NODES: dict[str, tuple[frozenset[str], bool]] = {
    "doc": (frozenset(), True),
    "paragraph": (frozenset({"textAlign"}), True),
    "heading": (frozenset({"level", "textAlign"}), True),
    "text": (frozenset(), False),
    "hardBreak": (frozenset(), False),
    "bulletList": (frozenset(), True),
    "orderedList": (frozenset({"start", "type"}), True),
    "listItem": (frozenset(), True),
    "taskList": (frozenset(), True),
    "taskItem": (frozenset({"checked"}), True),
    "blockquote": (frozenset(), True),
    "codeBlock": (frozenset({"language"}), True),
    "horizontalRule": (frozenset(), False),
    "table": (frozenset(), True),
    "tableRow": (frozenset(), True),
    "tableHeader": (frozenset({"colspan", "rowspan", "colwidth"}), True),
    "tableCell": (frozenset({"colspan", "rowspan", "colwidth"}), True),
    "image": (frozenset({"src", "alt", "title", "attachmentId", "width", "height", "align"}), False),
    "youtube": (frozenset({"src", "width", "height", "start"}), False),
    "button": (frozenset({"label", "href", "shortLinkId", "variant"}), False),
    "columns": (frozenset({"count"}), True),
    "column": (frozenset(), True),
    "callout": (frozenset({"tone"}), True),
    "socialLinks": (frozenset({"items"}), False),
    "spacer": (frozenset({"size"}), False),
}
_MARKS: dict[str, frozenset[str]] = {
    "bold": frozenset(),
    "italic": frozenset(),
    "underline": frozenset(),
    "strike": frozenset(),
    "code": frozenset(),
    "link": frozenset({"href", "target", "rel", "class"}),
    "highlight": frozenset({"color"}),
    "textStyle": frozenset({"color"}),
}


@dataclass
class PageContentRefs:
    """Tham chiếu sang module khác cần kiểm quyền sở hữu và đếm giới hạn."""

    attachment_ids: set[str] = field(default_factory=set)
    short_link_ids: set[str] = field(default_factory=set)
    images: int = 0
    videos: int = 0


def _fail(path: str, message: str) -> NoReturn:
    """Dừng kiểm tra và gắn lỗi vào vị trí của nội dung trang.

    Args:
        path: Đường dẫn node hoặc thuộc tính sai trong tài liệu.
        message: Mô tả lỗi để người dùng sửa nội dung.

    Raises:
        ValidationError: Luôn phát sinh, với chi tiết lỗi thuộc trường content.
    """
    raise ValidationError(details={"content": [f"{path}: {message}"]})


def _uuid(value: Any, path: str) -> str:
    """Chuẩn hóa định danh tham chiếu thành chuỗi UUID.

    Args:
        value: Giá trị định danh ảnh hoặc link rút gọn từ client.
        path: Vị trí dùng để gắn lỗi khi định danh không hợp lệ.

    Returns:
        Chuỗi UUID dạng chuẩn có dấu gạch ngang.

    Raises:
        ValidationError: Giá trị không chuyển được thành UUID.
    """
    try:
        return str(UUID(str(value)))
    except (TypeError, ValueError):
        _fail(path, "id không hợp lệ.")


def _url(value: Any, path: str, schemes: frozenset[str]) -> str:
    """Kiểm định dạng URL và giao thức cho từng loại nội dung.

    Args:
        value: URL từ client, tối đa 2048 ký tự và không chứa ký tự điều khiển.
        path: Vị trí dùng để gắn lỗi trong tài liệu.
        schemes: Tập giao thức cho phép; HTTP và HTTPS còn bắt buộc có hostname.

    Returns:
        URL gốc đạt kiểm tra, không chuẩn hóa đích hoặc kiểm quyền truy cập đích.

    Raises:
        ValidationError: Sai kiểu, độ dài, ký tự, giao thức hoặc thiếu hostname.
        ValueError: Bộ phân tích URL gặp cú pháp không thể phân tích.
    """
    if not isinstance(value, str) or len(value) > 2048 or any(ord(char) < 32 for char in value):
        _fail(path, "URL không hợp lệ.")
    parts = urlsplit(value)
    if parts.scheme not in schemes or (parts.scheme in {"http", "https"} and not parts.hostname):
        _fail(path, f"Chỉ chấp nhận URL {', '.join(sorted(schemes))}.")
    return str(value)


def _color(value: Any, path: str) -> str:
    """Kiểm màu HEX sáu chữ số và chuẩn hóa chữ thường.

    Args:
        value: Giá trị màu từ thuộc tính mark.
        path: Vị trí dùng để gắn lỗi màu trong tài liệu.

    Returns:
        Mã màu dạng #rrggbb.

    Raises:
        ValidationError: Giá trị không phải chuỗi màu dạng #RRGGBB.
    """
    if not (isinstance(value, str) and len(value) == 7 and value[0] == "#" and set(value[1:]) <= _HEX):
        _fail(path, "Màu phải dạng #RRGGBB.")
    return str(value).lower()


def _image_size(value: Any, key: str, path: str) -> int | str:
    """Chuẩn hóa kích thước ảnh theo giới hạn pixel hoặc phần trăm.

    Args:
        value: Số pixel hoặc chuỗi có hậu tố px hay %, không nhận boolean.
        key: Tên thuộc tính width hoặc height để mô tả lỗi.
        path: Vị trí ảnh dùng để gắn lỗi trong tài liệu.

    Returns:
        Số pixel đã làm tròn từ 1–4000, chuỗi 1–4000px hoặc chuỗi 10–100%.

    Raises:
        ValidationError: Giá trị sai định dạng hoặc ngoài khoảng cho phép.
    """
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        rounded = round(value)
        if not 1 <= rounded <= 4000:
            _fail(path, f"{key} phải từ 1 đến 4000.")
        return int(rounded)
    if isinstance(value, str):
        cleaned = value.strip()
        if cleaned.endswith("%") and cleaned[:-1].isdigit():
            pct = int(cleaned[:-1])
            if 10 <= pct <= 100:
                return f"{pct}%"
        if cleaned.endswith("px") and cleaned[:-2].isdigit():
            px = int(cleaned[:-2])
            if 1 <= px <= 4000:
                return f"{px}px"
    _fail(path, f"{key} không hợp lệ.")


def _check_attrs(node_type: str, attrs: dict[str, Any], path: str, refs: PageContentRefs) -> dict[str, Any]:
    """Kiểm và chuẩn hóa các thuộc tính đã được cho phép của node.

    Cập nhật bộ đếm và tập tham chiếu trong refs tại chỗ; caller chỉ dùng chúng
    khi toàn bộ tài liệu đạt kiểm tra. Quyền sở hữu được kiểm ở service sau đó.

    Args:
        node_type: Loại node đã nằm trong danh sách cho phép.
        attrs: Thuộc tính có tên hợp lệ của node, có thể chứa giá trị None.
        path: Vị trí node dùng để gắn lỗi trong tài liệu.
        refs: Bộ tích lũy ảnh, video và định danh cần kiểm quyền ở tầng service.

    Returns:
        Dict thuộc tính mới đã bỏ None và chuẩn hóa giá trị theo loại node.

    Raises:
        ValidationError: Giá trị thuộc tính không đáp ứng giới hạn của loại node.
    """
    attrs = {key: value for key, value in attrs.items() if value is not None}
    if "textAlign" in attrs and attrs["textAlign"] not in _ALIGN:
        _fail(path, "textAlign không hợp lệ.")
    if node_type == "heading" and attrs.get("level") not in (1, 2, 3):
        _fail(path, "Tiêu đề chỉ cấp 1–3.")
    if node_type == "image":
        refs.images += 1
        if "attachmentId" in attrs:
            attrs["attachmentId"] = _uuid(attrs["attachmentId"], path)
            refs.attachment_ids.add(attrs["attachmentId"])
            attrs["src"] = ""  # URL dựng lại lúc trả về theo attachment hiện tại
        else:
            attrs["src"] = _url(attrs.get("src"), path, frozenset({"https"}))
        if "align" in attrs and attrs["align"] not in _IMAGE_ALIGN:
            _fail(path, "align ảnh không hợp lệ.")
        for key in ("width", "height"):
            if key in attrs:
                attrs[key] = _image_size(attrs[key], key, path)
        for key in ("alt", "title"):
            if key in attrs and (not isinstance(attrs[key], str) or len(attrs[key]) > 300):
                _fail(path, f"{key} tối đa 300 ký tự.")
    if node_type == "youtube":
        refs.videos += 1
        src = _url(attrs.get("src"), path, frozenset({"https"}))
        if (urlsplit(src).hostname or "").lower() not in _YOUTUBE_HOSTS:
            _fail(path, "Video chỉ hỗ trợ YouTube.")
    if node_type == "button":
        if not isinstance(attrs.get("label"), str) or not 1 <= len(attrs["label"]) <= 120:
            _fail(path, "Nhãn nút 1–120 ký tự.")
        if "shortLinkId" in attrs:
            attrs["shortLinkId"] = _uuid(attrs["shortLinkId"], path)
            refs.short_link_ids.add(attrs["shortLinkId"])
            attrs["href"] = ""
        else:
            attrs["href"] = _url(attrs.get("href"), path, _LINK_SCHEMES)
    if node_type == "columns" and attrs.get("count") not in (2, 3):
        _fail(path, "Chỉ 2 hoặc 3 cột.")
    if node_type == "callout" and attrs.get("tone", "info") not in _TONES:
        _fail(path, "tone không hợp lệ.")
    if node_type == "spacer" and attrs.get("size", "md") not in {"sm", "md", "lg"}:
        _fail(path, "size chỉ sm, md, lg.")
    if node_type == "socialLinks":
        items = attrs.get("items")
        if not isinstance(items, list) or len(items) > 12:
            _fail(path, "Tối đa 12 liên kết mạng xã hội.")
        items = [item for item in items if isinstance(item, dict)]
        attrs["items"] = [
            {
                "platform": item.get("platform")
                if item.get("platform") in _SOCIAL
                else _fail(path, "platform lạ."),
                "url": _url(item.get("url"), path, _LINK_SCHEMES),
            }
            for item in items
            if isinstance(item, dict)
        ]
    return attrs


def _check_marks(marks: Any, path: str) -> list[dict[str, Any]]:
    """Kiểm định dạng chữ và chuẩn hóa thuộc tính của từng mark.

    Args:
        marks: Danh sách mark của node văn bản từ client.
        path: Vị trí node văn bản; chỉ số mark được nối vào khi báo lỗi.

    Returns:
        Danh sách mark mới, bỏ thuộc tính None, chuẩn hóa màu và rel của liên kết.

    Raises:
        ValidationError: Sai danh sách, loại mark, tên thuộc tính, URL hoặc màu.
    """
    if not isinstance(marks, list):
        _fail(path, "marks phải là mảng.")
    result = []
    for index, mark in enumerate(marks):
        mark_path = f"{path}.marks.{index}"
        mark_type = mark.get("type") if isinstance(mark, dict) else None
        if not isinstance(mark_type, str) or mark_type not in _MARKS:
            _fail(mark_path, f"mark '{mark_type}' không được hỗ trợ.")
        attrs = {key: value for key, value in (mark.get("attrs") or {}).items() if value is not None}
        if not set(attrs) <= _MARKS[mark_type]:
            _fail(mark_path, f"attr lạ: {sorted(set(attrs) - _MARKS[mark_type])}.")
        if mark_type == "link":
            attrs["href"] = _url(attrs.get("href"), mark_path, _LINK_SCHEMES)
            attrs["rel"] = "noopener noreferrer nofollow"
        if "color" in attrs:
            attrs["color"] = _color(attrs["color"], mark_path)
        result.append({"type": mark_type, **({"attrs": attrs} if attrs else {})})
    return result


def _check_node(node: Any, path: str, depth: int, refs: PageContentRefs) -> dict[str, Any]:
    """Kiểm đệ quy một node Tiptap và dựng bản nội dung đã chuẩn hóa.

    Tích lũy tham chiếu và bộ đếm vào refs, không tự kiểm quyền sở hữu hoặc ghi DB.

    Args:
        node: Node JSON chưa kiểm tra, có thể chứa nội dung con.
        path: Vị trí node dùng để gắn lỗi, bắt đầu từ content ở node gốc.
        depth: Độ sâu hiện tại, tính từ 0; vượt MAX_DEPTH thì từ chối.
        refs: Bộ tích lũy dùng chung cho toàn cây nội dung.

    Returns:
        Dict node mới với thuộc tính, văn bản, mark và các node con hợp lệ.

    Raises:
        ValidationError: Sai node, khóa, thuộc tính, nội dung con hoặc vượt giới hạn.
    """
    if depth > MAX_DEPTH:
        _fail(path, "Lồng quá sâu.")
    node_type = node.get("type") if isinstance(node, dict) else None
    if not isinstance(node_type, str) or node_type not in _NODES:
        _fail(path, f"node '{node_type}' không được hỗ trợ.")
    allowed, has_children = _NODES[node_type]
    unknown_keys = set(node) - {"type", "attrs", "content", "marks", "text"}
    if unknown_keys:
        _fail(path, f"khóa lạ: {sorted(unknown_keys)}.")
    attrs = node.get("attrs") or {}
    if not isinstance(attrs, dict) or not set(attrs) <= allowed:
        _fail(path, f"attr lạ: {sorted(set(attrs) - allowed) if isinstance(attrs, dict) else attrs}.")
    result: dict[str, Any] = {"type": node_type}
    normalized = _check_attrs(node_type, attrs, path, refs)
    if normalized:
        result["attrs"] = normalized
    if node_type == "text":
        text = node.get("text")
        if not isinstance(text, str) or not text or len(text) > MAX_TEXT_LENGTH:
            _fail(path, "text rỗng hoặc quá dài.")
        result["text"] = text
        if node.get("marks"):
            result["marks"] = _check_marks(node["marks"], path)
        return result
    if "marks" in node or "text" in node:
        _fail(path, "chỉ node text có marks/text.")
    children = node.get("content", [])
    if children and not has_children:
        _fail(path, "node này không có nội dung con.")
    if not isinstance(children, list):
        _fail(path, "content phải là mảng.")
    if node_type == "table" and len(children) > MAX_TABLE_ROWS:
        _fail(path, f"Bảng tối đa {MAX_TABLE_ROWS} dòng.")
    if node_type == "tableRow" and len(children) > MAX_TABLE_COLUMNS:
        _fail(path, f"Bảng tối đa {MAX_TABLE_COLUMNS} cột.")
    if children:
        result["content"] = [
            _check_node(child, f"{path}.content.{index}", depth + 1, refs)
            for index, child in enumerate(children)
        ]
    return result


def validate_page_content(value: Any) -> tuple[dict[str, Any], PageContentRefs]:
    """Kiểm và chuẩn hóa tài liệu Tiptap.

    Args:
        value: JSON client gửi.

    Returns:
        (tài liệu đã chuẩn hóa, tham chiếu cần kiểm sở hữu).

    Raises:
        ValidationError: Sai cấu trúc, node/mark lạ, URL nguy hiểm hoặc vượt giới hạn.
    """
    if not isinstance(value, dict) or value.get("type") != "doc":
        _fail("content", "phải là tài liệu Tiptap `{type: 'doc'}`.")
    if len(json.dumps(value, ensure_ascii=False).encode("utf-8")) > settings.CUSTOM_PAGE_CONTENT_MAX_BYTES:
        _fail("content", f"Nội dung vượt {settings.CUSTOM_PAGE_CONTENT_MAX_BYTES // 1024} KB.")
    refs = PageContentRefs()
    document = _check_node(value, "content", 0, refs)
    if refs.images > settings.CUSTOM_PAGE_MAX_IMAGES:
        _fail("content", f"Tối đa {settings.CUSTOM_PAGE_MAX_IMAGES} ảnh.")
    if refs.videos > settings.CUSTOM_PAGE_MAX_VIDEOS:
        _fail("content", f"Tối đa {settings.CUSTOM_PAGE_MAX_VIDEOS} video.")
    return document, refs


def walk_nodes(document: dict[str, Any]) -> list[dict[str, Any]]:
    """Mọi node của tài liệu (duyệt sâu), để dựng bản công khai.

    Args:
        document: Tài liệu đã validate.

    Returns:
        Danh sách node.
    """
    nodes, stack = [], [document]
    while stack:
        node = stack.pop()
        nodes.append(node)
        stack.extend(node.get("content", []))
    return nodes
