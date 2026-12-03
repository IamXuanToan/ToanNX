"""Làm sạch HTML email bằng danh sách thẻ/thuộc tính cho phép, không dùng regex để parse HTML."""

import html
import re
from html.parser import HTMLParser
from urllib.parse import urlsplit

_TAGS = frozenset(
    {
        "a",
        "b",
        "blockquote",
        "br",
        "caption",
        "center",
        "code",
        "col",
        "colgroup",
        "dd",
        "div",
        "dl",
        "dt",
        "em",
        "h1",
        "h2",
        "h3",
        "h4",
        "h5",
        "h6",
        "hr",
        "i",
        "img",
        "li",
        "ol",
        "p",
        "pre",
        "s",
        "small",
        "span",
        "strong",
        "sub",
        "sup",
        "table",
        "tbody",
        "td",
        "th",
        "thead",
        "tfoot",
        "tr",
        "u",
        "ul",
    }
)
_VOID_TAGS = frozenset({"br", "col", "hr", "img"})
_ATTRS = frozenset(
    {
        "align",
        "alt",
        "border",
        "cellpadding",
        "cellspacing",
        "colspan",
        "height",
        "rowspan",
        "title",
        "valign",
        "width",
    }
)
_STYLES = frozenset(
    {
        "background-color",
        "border",
        "border-bottom",
        "border-collapse",
        "border-color",
        "border-radius",
        "border-style",
        "border-top",
        "border-width",
        "color",
        "display",
        "font-family",
        "font-size",
        "font-style",
        "font-weight",
        "height",
        "line-height",
        "margin",
        "margin-bottom",
        "margin-left",
        "margin-right",
        "margin-top",
        "max-width",
        "min-width",
        "padding",
        "padding-bottom",
        "padding-left",
        "padding-right",
        "padding-top",
        "text-align",
        "text-decoration",
        "vertical-align",
        "white-space",
        "width",
    }
)
_CSS_VALUE = re.compile(r"^[a-zA-Z0-9\s#.,%()'\"+/-]+$")
_IMAGE_DATA = re.compile(r"^data:image/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$", re.I)
_URL_PLACEHOLDER = re.compile(r"^\{\{\s*[a-zA-Z0-9_]+\s*\}\}$")


class EmailHtmlSanitizer(HTMLParser):
    """Dựng lại HTML email từ token đã parse, bỏ mọi khả năng thực thi script/nhúng tài liệu."""

    def __init__(self) -> None:
        """Khởi tạo parser giải entity trong thuộc tính trước khi kiểm scheme."""
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []

    def sanitize(self, raw_html: str) -> str:
        """Làm sạch một tài liệu; trạng thái được đặt lại trước mỗi lần gọi.

        Args:
            raw_html: HTML do người dùng soạn hoặc kết quả trộn biến.

        Returns:
            HTML chỉ chứa markup và URL cho phép; text luôn được escape.
        """
        self.reset()
        self.parts = []
        self.feed(raw_html)
        self.close()
        return "".join(self.parts).strip()

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        """Dựng thẻ hợp lệ và bỏ thuộc tính không thuộc allowlist.

        Args:
            tag: Tên thẻ đã được parser chuẩn hóa.
            attrs: Thuộc tính với giá trị đã giải HTML entity.
        """
        if tag not in _TAGS:
            return
        clean: dict[str, str] = {}
        for name, value in attrs:
            if value is None:
                continue
            if name in _ATTRS:
                clean[name] = value
            elif name == "style":
                safe_style = self._style(value)
                if safe_style:
                    clean[name] = safe_style
            elif (tag == "a" and name == "href") or (tag == "img" and name == "src"):
                if self._safe_url(value, image=tag == "img"):
                    clean[name] = value.strip()
            elif tag == "a" and name == "target" and value in {"_blank", "_self"}:
                clean[name] = value
        if tag == "a":
            clean["rel"] = "noopener noreferrer"
        attributes = "".join(f' {name}="{html.escape(value, quote=True)}"' for name, value in clean.items())
        self.parts.append(f"<{tag}{attributes}>")

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        """Chuẩn hóa thẻ tự đóng, không cho parser hiểu lại thuộc tính thô.

        Args:
            tag: Tên thẻ.
            attrs: Danh sách thuộc tính đã parse.
        """
        self.handle_starttag(tag, attrs)
        self.handle_endtag(tag)

    def handle_endtag(self, tag: str) -> None:
        """Chỉ giữ thẻ đóng hợp lệ, không tạo lại phần tử bị cấm.

        Args:
            tag: Tên thẻ cần đóng.
        """
        if tag in _TAGS and tag not in _VOID_TAGS:
            self.parts.append(f"</{tag}>")

    def handle_data(self, data: str) -> None:
        """Escape text để phần nội dung từ thẻ bị loại không biến trở lại thành markup.

        Args:
            data: Text đã parse, bao gồm nội dung thẻ không được phép.
        """
        self.parts.append(html.escape(data, quote=False))

    def _safe_url(self, value: str, *, image: bool) -> bool:
        """Kiểm URL sau giải entity, loại ký tự điều khiển và scheme thực thi.

        Args:
            value: Giá trị URL đã parse.
            image: True cho nguồn ảnh, False cho liên kết.

        Returns:
            True với URL http/https, ảnh cid/data bitmap, link mailto/tel hoặc placeholder chờ trộn biến.
        """
        cleaned = value.strip()
        if not cleaned or any(ord(char) < 32 or ord(char) == 127 for char in cleaned):
            return False
        # Mẫu lưu trước khi trộn biến cần giữ chỗ URL; kết quả render luôn được lọc lại sau thay biến.
        if _URL_PLACEHOLDER.fullmatch(cleaned):
            return True
        if image and _IMAGE_DATA.fullmatch(cleaned):
            return True
        try:
            parts = urlsplit(cleaned)
            if parts.scheme in {"http", "https"}:
                return bool(parts.hostname)
            return (
                parts.scheme == "cid"
                if image
                else parts.scheme in {"mailto", "tel"} or cleaned.startswith("#")
            )
        except ValueError:
            return False

    def _style(self, value: str) -> str:
        """Giữ CSS trình bày email đơn giản; không cho URL, escape hoặc biểu thức CSS.

        Args:
            value: Thuộc tính style đã giải entity.

        Returns:
            Các khai báo an toàn, nối bằng dấu chấm phẩy.
        """
        declarations = []
        for declaration in value.split(";"):
            name, separator, raw = declaration.partition(":")
            name, raw = name.strip().lower(), raw.strip()
            if (
                separator
                and name in _STYLES
                and _CSS_VALUE.fullmatch(raw)
                and not re.search(r"url\s*\(|expression\s*\(|javascript|vbscript", raw, re.I)
            ):
                declarations.append(f"{name}:{raw}")
        return ";".join(declarations)
