"""Chặn URL model bịa: chỉ giữ URL có trong dữ liệu tool, tin người dùng hoặc origin hệ thống."""

import re
from typing import Any
from urllib.parse import urlsplit

_MARKDOWN_LINK = re.compile(r"\[([^\]]*)\]\((https?://[^\s)]+)\)")
_BARE_URL = re.compile(r"https?://[^\s<>()\[\]\"'`]+")
_TRAILING = ".,;:!?*_"


# Markup gọi tool một số model tự in vào nội dung (DSML, `<｜...｜>`, `tool_calls>`...): không hiện ra.
_TOOL_MARKUP_LINE = re.compile(
    r"(DSML|<\s*/?\s*[|｜]|[|｜]\s*(invoke|parameter|tool_calls|function_calls)"
    r"|</?\s*(tool_calls|function_calls|invoke)\b)",
    re.IGNORECASE,
)


class AssistantReplyGuard:
    """Thay URL lạ bằng URL thật cùng slug (nếu có thẻ kết quả) hoặc gỡ bỏ, giữ nguyên chữ còn lại."""

    def strip_tool_markup(self, text: str) -> str:
        """Bỏ các dòng chứa markup gọi tool bị model in lẫn vào câu trả lời.

        Args:
            text: Nội dung văn bản cần xử lý.

        Returns:
            Nội dung đã bỏ phần markup lời gọi công cụ để tránh lộ cấu trúc nội bộ trong chat.
        """
        kept = [line for line in (text or "").splitlines() if not _TOOL_MARKUP_LINE.search(line)]
        return "\n".join(kept).strip()

    def sanitize(
        self,
        text: str,
        *,
        trusted_texts: list[str],
        origin: str = "",
        cards: list[dict[str, Any]] | None = None,
    ) -> str:
        """Văn bản đã lọc URL; `trusted_texts` gồm tin người dùng và output tool (JSON) của lượt này.

        Args:
            text: Nội dung văn bản cần xử lý.
            trusted_texts: Các nội dung lấy từ dữ liệu server dùng làm căn cứ đối chiếu.
            origin: Origin frontend dùng để dựng liên kết xem lại bản ghi. Mặc định ''.
            cards: Các thẻ kết quả được dựng từ dữ liệu server. Mặc định None.

        Returns:
            Nội dung phản hồi sau khi guard đối chiếu URL và loại hoặc thay liên kết không tin cậy.
        """
        if not text:
            return text
        trusted_blob = "\n".join(item for item in trusted_texts if item)
        card_urls = [str(card.get("url") or "") for card in (cards or []) if card.get("url")]

        def is_trusted(url: str) -> bool:
            """Kiểm URL có nằm trong dữ liệu server hoặc nội dung đã tin cậy.

            Args:
                url: URL đích cần phân tích hoặc gửi request.

            Returns:
                True khi URL có căn cứ từ dữ liệu server hoặc nội dung được guard tin cậy.
            """
            if url in trusted_blob or url in card_urls:
                return True
            return bool(origin) and url.startswith(origin.rstrip("/") + "/")

        def replacement(url: str) -> str | None:
            """Thay liên kết không tin cậy bằng biểu diễn được guard cho phép.

            Args:
                url: URL đích cần phân tích hoặc gửi request.

            Returns:
                Phần nội dung thay thế URL sau khi đối chiếu với nguồn dữ liệu tin cậy.
            """
            last = urlsplit(url).path.rstrip("/").rsplit("/", 1)[-1].lower()
            for real in card_urls:
                if last and urlsplit(real).path.rstrip("/").rsplit("/", 1)[-1].lower() == last:
                    return real
            return None

        def fix_markdown(match: re.Match[str]) -> str:
            """Kiểm và thay URL trong cú pháp liên kết Markdown.

            Args:
                match: Kết quả khớp biểu thức chính quy cần chuyển thành nội dung thay thế.

            Returns:
                Biểu diễn liên kết Markdown sau khi URL được guard đối chiếu nguồn tin cậy.
            """
            label, url = match.group(1), match.group(2)
            if is_trusted(url):
                return match.group(0)
            real = replacement(url)
            return f"[{label}]({real})" if real else label

        result = _MARKDOWN_LINK.sub(fix_markdown, text)

        def fix_bare(match: re.Match[str]) -> str:
            """Kiểm và thay URL dạng văn bản không có nhãn Markdown.

            Args:
                match: Kết quả khớp biểu thức chính quy cần chuyển thành nội dung thay thế.

            Returns:
                URL dạng văn bản sau khi guard đối chiếu nguồn tin cậy và áp dụng thay thế cần thiết.
            """
            raw = match.group(0)
            url = raw.rstrip(_TRAILING)
            tail = raw[len(url) :]
            if is_trusted(url):
                return raw
            real = replacement(url)
            return (real or "") + tail

        # Chỉ quét URL trần ngoài cú pháp Markdown đã xử lý: URL trong `(...)` của link hợp lệ được giữ.
        parts = re.split(r"(\[[^\]]*\]\(https?://[^\s)]+\))", result)
        cleaned = [
            part if part.startswith("[") and "](" in part else _BARE_URL.sub(fix_bare, part) for part in parts
        ]
        return re.sub(r"[ \t]+\n", "\n", "".join(cleaned)).strip()
