"""Định dạng phản hồi Telegram HTML an toàn, cắt đoạn dài & hỗ trợ gửi DM kèm phát hiện lỗi 403."""

import html
import re
from typing import Any

from app.system.services.telegram_bot_service import TelegramBotService
from app.system.services.telegram_client import TelegramClient
from app.system.types.telegram_send_result import TelegramSendResult
from app.workspace.constants.workspace_defaults import (
    QUICK_REPLY_BUTTONS_PER_ROW,
    QUICK_REPLY_CALLBACK_PREFIX,
)

MAX_TELEGRAM_CHARS = 3800


class TelegramAssistantReplyService:
    """Gửi câu trả lời của Trợ lý AI về Telegram chat/DM qua Bot hệ thống chung."""

    def __init__(
        self,
        bot_service: TelegramBotService | None = None,
        client: TelegramClient | None = None,
    ) -> None:
        """Khởi tạo service đọc token Bot chung và Telegram HTTP client.

        Args:
            bot_service: Service `TelegramBotService` cung cấp nghiệp vụ phụ thuộc. None để khởi tạo
                `TelegramBotService` mặc định.
            client: Client dịch vụ ngoài được truyền vào để gửi request hoặc thay thế khi kiểm thử. None để
                khởi
                tạo `TelegramClient` mặc định.
        """
        self.bot_service = bot_service or TelegramBotService()
        self.client = client or TelegramClient()

    def send_reply(
        self,
        chat_id: str | int,
        text: str,
        *,
        reply_to_message_id: int | None = None,
        model_used: str = "",
        quick_replies: list[dict[str, Any]] | None = None,
        quick_input: dict[str, Any] | None = None,
        processing_message_id: int | None = None,
        owner_telegram_id: int | None = None,
    ) -> TelegramSendResult:
        """Escape HTML an toàn, gắn nhãn model nhỏ nếu cần và gửi qua Telegram Bot API.

        Có lựa chọn → bàn phím inline (bấm là chọn); chỉ cần gõ tự do → `force_reply` mở sẵn ô trả lời.
        Bàn phím gắn vào đoạn cuối khi tin bị chia nhỏ.

        Args:
            chat_id: Định danh chat Telegram cần gửi hoặc xử lý.
            text: Nội dung văn bản cần xử lý.
            reply_to_message_id: Định danh tin nhắn Telegram mà phản hồi cần trả lời. Mặc định None.
            model_used: Tên mô hình AI đã được sử dụng để tạo phản hồi. Mặc định ''.
            quick_replies: Các lựa chọn trả lời nhanh đã chuẩn bị cho người dùng. Mặc định None.
            quick_input: Giá trị nhập nhanh do người dùng lựa chọn. Mặc định None.
            processing_message_id: Định danh tin nhắn trạng thái đang xử lý của Telegram. Mặc định None.
            owner_telegram_id: Định danh Telegram của chủ sở hữu cấu hình. Mặc định None.

        Returns:
            Kết quả gửi đoạn tin nhắn cuối cùng; các đoạn trước được gửi lần lượt theo thứ tự.
        """
        if not self.bot_service.is_configured():
            return TelegramSendResult(ok=False, error_code="TELEGRAM_BOT_MISSING")

        token = self.bot_service.token()
        body = self._markdown_to_telegram_html(text or "")
        if model_used and model_used not in ("slash", "fallback"):
            body = f"{body}\n\n<i>🤖 {html.escape(model_used)}</i>"

        chunks = self._split_chunks(body)
        markup = self.build_reply_markup(quick_replies, quick_input, owner_telegram_id=owner_telegram_id)
        last_result = TelegramSendResult(ok=True)
        for idx, chunk in enumerate(chunks):
            if (
                idx == 0
                and processing_message_id is not None
                and not (markup and markup.get("force_reply"))
                and self.client.edit_message(
                    token,
                    str(chat_id),
                    processing_message_id,
                    chunk,
                    reply_markup=markup if len(chunks) == 1 else None,
                )
            ):
                last_result = TelegramSendResult(ok=True, message_id=str(processing_message_id))
                continue
            reply_id = reply_to_message_id if idx == 0 else None
            extra = {"reply_markup": markup} if markup and idx == len(chunks) - 1 else {}
            last_result = self.client.send_message(
                token,
                str(chat_id),
                chunk,
                reply_to_message_id=reply_id,
                **extra,
            )
            if not last_result.ok:
                return last_result
            if idx == 0 and processing_message_id is not None and markup and markup.get("force_reply"):
                # ForceReply chỉ gắn được khi gửi tin mới; dọn tin đang xử lý sau khi gửi thành công.
                self.client.delete_message(token, str(chat_id), processing_message_id)
        return last_result

    def build_reply_markup(
        self,
        quick_replies: list[dict[str, Any]] | None,
        quick_input: dict[str, Any] | None,
        *,
        owner_telegram_id: int | None = None,
    ) -> dict[str, Any] | None:
        """Bàn phím inline 2 nút/hàng (`callback_data` = `aqr:<số thứ tự>`) hoặc `force_reply` có gợi ý.

        Args:
            quick_replies: Các lựa chọn trả lời nhanh đã chuẩn bị cho người dùng.
            quick_input: Giá trị nhập nhanh do người dùng lựa chọn.
            owner_telegram_id: Định danh Telegram của chủ sở hữu cấu hình. Mặc định None.

        Returns:
            Dict kết quả gồm các khóa `force_reply`, `selective`, `input_field_placeholder`,
                `inline_keyboard`.
        """
        owner_prefix = f"{owner_telegram_id}:" if owner_telegram_id else ""
        buttons = [
            {
                "text": str(item.get("caption") or "")[:64],
                "callback_data": f"{QUICK_REPLY_CALLBACK_PREFIX}{owner_prefix}{idx}",
            }
            for idx, item in enumerate(quick_replies or [], start=1)
            if item.get("caption")
        ]
        if buttons:
            rows = [
                buttons[start : start + QUICK_REPLY_BUTTONS_PER_ROW]
                for start in range(0, len(buttons), QUICK_REPLY_BUTTONS_PER_ROW)
            ]
            return {"inline_keyboard": rows}
        if quick_input:
            return {
                "force_reply": True,
                "selective": True,
                "input_field_placeholder": str(quick_input.get("placeholder") or "")[:64],
            }
        return None

    def acknowledge_choice(
        self, callback_query_id: str, chat_id: str, message_id: int | None, label: str
    ) -> None:
        """Tắt vòng xoay trên nút, báo "Đã chọn …" và gỡ bàn phím khỏi câu hỏi đã trả lời.

        Args:
            callback_query_id: Định danh callback query Telegram cần xác nhận.
            chat_id: Định danh chat Telegram cần gửi hoặc xử lý.
            message_id: Định danh tin nhắn Telegram cần cập nhật hoặc tham chiếu.
            label: Nhãn hiển thị của trường hoặc lựa chọn.
        """
        if not self.bot_service.is_configured():
            return
        token = self.bot_service.token()
        self.client.answer_callback_query(token, callback_query_id, f"Đã chọn: {label}")
        if message_id is not None:
            self.client.clear_inline_keyboard(token, chat_id, message_id)

    def reject_choice(self, callback_query_id: str, text: str) -> None:
        """Báo người bấm không có quyền chọn (VD thành viên khác trong nhóm).

        Args:
            callback_query_id: Định danh callback query Telegram cần xác nhận.
            text: Nội dung văn bản cần xử lý.
        """
        if self.bot_service.is_configured():
            self.client.answer_callback_query(self.bot_service.token(), callback_query_id, text)

    def delete_user_message(self, chat_id: str, message_id: int) -> bool:
        """Xóa tin người dùng vừa gõ giá trị bí mật (mật khẩu) khỏi khung chat Telegram nếu bot có quyền.

        Args:
            chat_id: Định danh chat Telegram cần gửi hoặc xử lý.
            message_id: Định danh tin nhắn Telegram cần cập nhật hoặc tham chiếu.

        Returns:
            True khi xóa được tin nhắn người dùng theo quyền Telegram hiện có, ngược lại False.
        """
        if not self.bot_service.is_configured():
            return False
        return self.client.delete_message(self.bot_service.token(), chat_id, message_id)

    def send_private_dm_with_fallback(
        self,
        *,
        dm_chat_id: int,
        group_chat_id: str | int,
        group_reply_to_message_id: int | None,
        private_text: str,
        model_used: str = "",
        processing_message_id: int | None = None,
    ) -> TelegramSendResult:
        """Gửi chi tiết riêng tư qua DM; nếu `403` do chưa `/start` DM → hướng dẫn ngắn tại Group.

        Args:
            dm_chat_id: Định danh chat riêng để gửi nội dung cá nhân.
            group_chat_id: Định danh nhóm Telegram nhận thông báo chung.
            group_reply_to_message_id: Tin nhắn trong nhóm mà phản hồi cần trả lời.
            private_text: Nội dung riêng tư chỉ được gửi tới chat cá nhân.
            model_used: Tên mô hình AI đã được sử dụng để tạo phản hồi. Mặc định ''.
            processing_message_id: Định danh tin nhắn trạng thái đang xử lý của Telegram. Mặc định None.

        Returns:
            Kết quả gửi vào chat riêng; dùng nhánh dự phòng theo trạng thái và cấu hình khi gửi không được.
        """
        dm_result = self.send_reply(dm_chat_id, private_text, model_used=model_used)
        if dm_result.ok:
            return self.send_reply(
                group_chat_id,
                "🔒 Đã gửi thông tin riêng tư vào tin nhắn riêng (DM) của bạn.",
                reply_to_message_id=group_reply_to_message_id,
                processing_message_id=processing_message_id,
            )

        info = self.bot_service.bot_info()
        bot_url = str(info.get("bot_url") or "").strip()
        hint = (
            f"Bạn cần bấm Start với bot tại {bot_url} để nhận chi tiết riêng tư qua DM."
            if bot_url
            else "Bạn cần mở chat riêng (DM) và bấm Start với bot trước để nhận chi tiết."
        )
        return self.send_reply(
            group_chat_id,
            f"⚠️ Chưa gửi được DM riêng tư. {hint}",
            reply_to_message_id=group_reply_to_message_id,
            processing_message_id=processing_message_id,
        )

    def _markdown_to_telegram_html(self, text: str) -> str:
        """Chuyển Markdown phổ biến của LLM sang thẻ HTML chuẩn của Telegram Bot API.

        Args:
            text: Nội dung văn bản cần xử lý.

        Returns:
            HTML chỉ dùng các thẻ định dạng được Telegram Bot API hỗ trợ.
        """
        placeholders: dict[str, str] = {}

        def store(rendered: str) -> str:
            """Giữ HTML đã xử lý bằng placeholder để bước thay thế tiếp theo không làm hỏng thẻ.

            Args:
                rendered: Nội dung HTML hoặc văn bản đã được định dạng.

            Returns:
                Placeholder duy nhất ánh xạ tới đoạn HTML đã xử lý, tránh bị thay thế lại ở bước sau.
            """
            key = f"\x00TGPH{len(placeholders)}\x00"
            placeholders[key] = rendered
            return key

        def replace_fenced(match: re.Match[str]) -> str:
            """Escape nội dung khối mã và lưu trong thẻ pre Telegram.

            Args:
                match: Kết quả khớp biểu thức chính quy cần chuyển thành nội dung thay thế.

            Returns:
                Placeholder cho khối mã đã escape và bọc trong thẻ pre.
            """
            code = html.escape(match.group(1).strip("\r\n"))
            return store(f"<pre>{code}</pre>")

        def replace_inline(match: re.Match[str]) -> str:
            """Escape nội dung mã nội tuyến và lưu trong thẻ code Telegram.

            Args:
                match: Kết quả khớp biểu thức chính quy cần chuyển thành nội dung thay thế.

            Returns:
                Placeholder cho mã nội tuyến đã escape và bọc trong thẻ code.
            """
            return store(f"<code>{html.escape(match.group(1))}</code>")

        working = re.sub(r"```[a-zA-Z0-9_-]*\n([\s\S]*?)```", replace_fenced, text)
        working = re.sub(r"`([^`\n]+)`", replace_inline, working)
        working = html.escape(working)

        working = re.sub(
            r"\[([^\]]+)\]\((https?://[^\s)]+)\)",
            lambda m: store(f'<a href="{html.escape(m.group(2), quote=True)}">{m.group(1)}</a>'),
            working,
        )
        working = re.sub(r"^#{1,6}\s+(.+)$", r"<b>\1</b>", working, flags=re.MULTILINE)
        working = re.sub(r"^&gt;\s?(.*)$", r"<blockquote>\1</blockquote>", working, flags=re.MULTILINE)
        working = working.replace("</blockquote>\n<blockquote>", "\n")
        working = re.sub(r"^[-*]\s+(.+)$", r"• \1", working, flags=re.MULTILINE)
        working = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", working)
        working = re.sub(r"__(.+?)__", r"<b>\1</b>", working)
        working = re.sub(r"~~(.+?)~~", r"<s>\1</s>", working)
        working = re.sub(r"(?<!\*)\*(?!\s)([^*\n]+?)(?<!\s)\*(?!\*)", r"<i>\1</i>", working)

        for key, rendered in placeholders.items():
            working = working.replace(key, rendered)
        return working

    def _split_chunks(self, text: str) -> list[str]:
        """Tách nội dung thành các tin nhắn không vượt giới hạn Telegram.

        Args:
            text: Nội dung văn bản cần xử lý.

        Returns:
            Các đoạn tin nhắn theo thứ tự, mỗi đoạn không vượt giới hạn số ký tự Telegram.
        """
        if len(text) <= MAX_TELEGRAM_CHARS:
            return [text]
        chunks: list[str] = []
        remaining = text
        while remaining:
            if len(remaining) <= MAX_TELEGRAM_CHARS:
                chunks.append(remaining)
                break
            cut = remaining.rfind("\n", 0, MAX_TELEGRAM_CHARS)
            if cut <= 0:
                cut = MAX_TELEGRAM_CHARS
            chunks.append(remaining[:cut].rstrip())
            remaining = remaining[cut:].lstrip("\n")
        return chunks
