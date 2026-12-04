"""Client Telegram Bot API cho bot ENV chung; token chỉ đi qua tham số, không log."""

import logging
from typing import Any

import requests

from app.core.exceptions.business_rule_error import BusinessRuleError
from app.system.constants.notification_defaults import TELEGRAM_API_BASE, TELEGRAM_TIMEOUT_SECONDS
from app.system.constants.notification_error_code import NotificationErrorCode
from app.system.types.telegram_send_result import TelegramSendResult

logger = logging.getLogger(__name__)
HTTP_UNAUTHORIZED = 401
HTTP_NOT_FOUND = 404
# `callback_query`: người dùng bấm nút inline (lựa chọn nhanh của Trợ lý AI).
TELEGRAM_ALLOWED_UPDATES = ("message", "my_chat_member", "callback_query")


class TelegramClient:
    """Quản lý webhook, xác minh chat và gửi/sửa tin qua bot chung với timeout hữu hạn."""

    def __init__(self, session: requests.Session | None = None) -> None:
        """Khởi tạo client.

        Args:
            session: HTTP session hoặc phiên đăng nhập được caller cung cấp. None để khởi tạo
                `requests.Session`
                mặc định.
        """
        self.session = session or requests.Session()

    def get_me(self, token: str) -> dict[str, Any]:
        """Thông tin bot; token sai → `TELEGRAM_BOT_TOKEN_INVALID`.

        Args:
            token: Token xác thực dịch vụ; chỉ dùng cho request, không đưa vào phản hồi hoặc log.

        Returns:
            Object thông tin Bot từ Telegram, gồm ID và username khi có.
        """
        return self._call(token, "getMe", {})

    def get_webhook_info(self, token: str) -> dict[str, Any]:
        """Kiểm tra trạng thái webhook hiện tại của bot.

        Args:
            token: Token xác thực dịch vụ; chỉ dùng cho request, không đưa vào phản hồi hoặc log.

        Returns:
            Object trạng thái webhook hiện tại do Telegram trả về.
        """
        result = self._call(token, "getWebhookInfo", {})
        return result if isinstance(result, dict) else {}

    def set_webhook(self, token: str, url: str, *, secret_token: str = "") -> Any:
        """Đăng ký webhook nhận sự kiện Telegram cho bot chung.

        Args:
            token: Token xác thực dịch vụ; chỉ dùng cho request, không đưa vào phản hồi hoặc log.
            url: URL đích cần phân tích hoặc gửi request.
            secret_token: Bí mật dùng khi đăng ký webhook Telegram. Mặc định ''.

        Returns:
            True khi Telegram chấp nhận cấu hình webhook, ngược lại False theo xử lý lỗi của client.
        """
        payload: dict[str, Any] = {
            "url": url,
            "allowed_updates": list(TELEGRAM_ALLOWED_UPDATES),
        }
        if secret_token:
            payload["secret_token"] = secret_token
        return self._call(token, "setWebhook", payload)

    def get_updates(self, token: str, *, offset: int | None = None, timeout: int = 0) -> list[dict[str, Any]]:
        """Cập nhật gần đây của bot (dùng cho nút Kiểm tra hoặc polling local).

        Args:
            token: Token xác thực dịch vụ; chỉ dùng cho request, không đưa vào phản hồi hoặc log.
            offset: Vị trí bắt đầu, tính từ 0 trong danh sách kết quả. Mặc định None.
            timeout: Thời gian chờ tối đa cho lời gọi bên ngoài. Mặc định 0.

        Returns:
            Các object update do Telegram trả về theo offset và loại update được hỗ trợ; rỗng nếu result
                không phải danh sách.
        """
        payload: dict[str, Any] = {"allowed_updates": list(TELEGRAM_ALLOWED_UPDATES)}
        if offset is not None:
            payload["offset"] = int(offset)
        long_poll_timeout = max(0, min(int(timeout), 30)) if timeout > 0 else 0
        if long_poll_timeout > 0:
            payload["timeout"] = long_poll_timeout
        result = self._call(
            token,
            "getUpdates",
            payload,
            timeout_seconds=TELEGRAM_TIMEOUT_SECONDS + long_poll_timeout,
        )
        return result if isinstance(result, list) else []

    def get_chat_member(self, token: str, chat_id: str, user_id: int) -> dict[str, Any]:
        """Vai trò của bot trong chat.

        Args:
            token: Token xác thực dịch vụ; chỉ dùng cho request, không đưa vào phản hồi hoặc log.
            chat_id: Định danh chat Telegram cần gửi hoặc xử lý.
            user_id: Khóa chính người dùng cần tra cứu.

        Returns:
            Object trạng thái và quyền thành viên Bot trong chat được yêu cầu.
        """
        return self._call(token, "getChatMember", {"chat_id": chat_id, "user_id": user_id})

    def get_chat(self, token: str, chat_id: str) -> dict[str, Any]:
        """Đọc quyền mặc định của nhóm để kiểm khả năng gửi của bot là thành viên thường.

        Args:
            token: Token xác thực dịch vụ; chỉ dùng cho request, không đưa vào phản hồi hoặc log.
            chat_id: Định danh chat Telegram cần gửi hoặc xử lý.

        Returns:
            Object thông tin chat do Telegram trả về.
        """
        return self._call(token, "getChat", {"chat_id": chat_id})

    def send_message(
        self,
        token: str,
        chat_id: str,
        html: str,
        *,
        reply_to_message_id: int | None = None,
        reply_markup: dict[str, Any] | None = None,
    ) -> TelegramSendResult:
        """Gửi tin HTML (kèm bàn phím inline / force_reply nếu có); đổi lỗi Telegram thành mã ổn định.

        Args:
            token: Token xác thực dịch vụ; chỉ dùng cho request, không đưa vào phản hồi hoặc log.
            chat_id: Định danh chat Telegram cần gửi hoặc xử lý.
            html: Nội dung HTML cần lọc hoặc chuyển đổi.
            reply_to_message_id: Định danh tin nhắn Telegram mà phản hồi cần trả lời. Mặc định None.
            reply_markup: Cấu hình bàn phím hoặc nút chọn của Telegram. Mặc định None.

        Returns:
            TelegramSendResult gồm ok, message_id khi gửi thành công; lỗi có error_code và thông tin retry
                hoặc migrate chat khi Telegram trả về.
        """
        payload: dict[str, Any] = {
            "chat_id": chat_id,
            "text": html,
            "parse_mode": "HTML",
            "disable_web_page_preview": True,
        }
        if reply_to_message_id is not None:
            payload["reply_to_message_id"] = int(reply_to_message_id)
        if reply_markup:
            payload["reply_markup"] = reply_markup
        try:
            response = self.session.post(
                self._url(token, "sendMessage"),
                json=payload,
                timeout=TELEGRAM_TIMEOUT_SECONDS,
            )
            body = response.json()
        except (requests.RequestException, ValueError):
            return TelegramSendResult(ok=False, error_code=NotificationErrorCode.TELEGRAM_UNAVAILABLE)
        if body.get("ok"):
            return TelegramSendResult(ok=True, message_id=str(body.get("result", {}).get("message_id", "")))
        parameters = body.get("parameters") or {}
        code = int(body.get("error_code") or response.status_code)
        if code in (HTTP_UNAUTHORIZED, HTTP_NOT_FOUND):
            return TelegramSendResult(ok=False, error_code=NotificationErrorCode.TELEGRAM_BOT_TOKEN_INVALID)
        return TelegramSendResult(
            ok=False,
            error_code=f"TELEGRAM_{code}",
            retry_after=parameters.get("retry_after"),
            migrate_to_chat_id=str(parameters["migrate_to_chat_id"])
            if parameters.get("migrate_to_chat_id")
            else None,
        )

    def answer_callback_query(self, token: str, callback_query_id: str, text: str = "") -> bool:
        """Tắt vòng xoay chờ trên nút vừa bấm (kèm thông báo ngắn); lỗi chỉ log, không chặn luồng.

        Args:
            token: Token xác thực dịch vụ; chỉ dùng cho request, không đưa vào phản hồi hoặc log.
            callback_query_id: Định danh callback query Telegram cần xác nhận.
            text: Nội dung văn bản cần xử lý. Mặc định ''.

        Returns:
            True khi xác nhận callback query thành công, ngược lại False.
        """
        payload: dict[str, Any] = {"callback_query_id": callback_query_id}
        if text:
            payload["text"] = text[:200]
        return self._call_quietly(token, "answerCallbackQuery", payload)

    def edit_message(
        self,
        token: str,
        chat_id: str,
        message_id: int,
        html: str,
        *,
        reply_markup: dict[str, Any] | None = None,
    ) -> bool:
        """Đổi tin trạng thái thành câu trả lời; Telegram chỉ cho gắn bàn phím inline khi sửa.

        Args:
            token: Token xác thực dịch vụ; chỉ dùng cho request, không đưa vào phản hồi hoặc log.
            chat_id: Định danh chat Telegram cần gửi hoặc xử lý.
            message_id: Định danh tin nhắn Telegram cần cập nhật hoặc tham chiếu.
            html: Nội dung HTML cần lọc hoặc chuyển đổi.
            reply_markup: Cấu hình bàn phím hoặc nút chọn của Telegram. Mặc định None.

        Returns:
            True khi cập nhật nội dung tin nhắn thành công, ngược lại False.
        """
        payload: dict[str, Any] = {
            "chat_id": chat_id,
            "message_id": message_id,
            "text": html,
            "parse_mode": "HTML",
            "disable_web_page_preview": True,
        }
        if reply_markup and "inline_keyboard" in reply_markup:
            payload["reply_markup"] = reply_markup
        return self._call_quietly(token, "editMessageText", payload)

    def clear_inline_keyboard(self, token: str, chat_id: str, message_id: int) -> bool:
        """Gỡ bàn phím inline khỏi tin đã chọn xong để không bấm lại lựa chọn cũ.

        Args:
            token: Token xác thực dịch vụ; chỉ dùng cho request, không đưa vào phản hồi hoặc log.
            chat_id: Định danh chat Telegram cần gửi hoặc xử lý.
            message_id: Định danh tin nhắn Telegram cần cập nhật hoặc tham chiếu.

        Returns:
            True khi gỡ bàn phím nội tuyến thành công, ngược lại False.
        """
        payload = {"chat_id": chat_id, "message_id": int(message_id), "reply_markup": {"inline_keyboard": []}}
        return self._call_quietly(token, "editMessageReplyMarkup", payload)

    def delete_message(self, token: str, chat_id: str, message_id: int) -> bool:
        """Xóa tin (VD tin người dùng vừa gõ mật khẩu); bot thiếu quyền thì bỏ qua.

        Args:
            token: Token xác thực dịch vụ; chỉ dùng cho request, không đưa vào phản hồi hoặc log.
            chat_id: Định danh chat Telegram cần gửi hoặc xử lý.
            message_id: Định danh tin nhắn Telegram cần cập nhật hoặc tham chiếu.

        Returns:
            True khi Telegram chấp nhận xóa tin nhắn, ngược lại False.
        """
        return self._call_quietly(token, "deleteMessage", {"chat_id": chat_id, "message_id": int(message_id)})

    def _call_quietly(self, token: str, method: str, payload: dict[str, Any]) -> bool:
        """Gọi Telegram và chuyển lỗi nghiệp vụ thành trạng thái thất bại.

        Args:
            token: Token xác thực dịch vụ; chỉ dùng cho request, không đưa vào phản hồi hoặc log.
            method: Tên method của API bên ngoài cần gọi.
            payload: Payload đã nhận hoặc chuẩn bị để chuyển sang bước xử lý tiếp theo.

        Returns:
            True khi Telegram chấp nhận request, False khi client gặp lỗi nghiệp vụ đã xử lý.
        """
        try:
            self._call(token, method, payload)
        except BusinessRuleError:
            return False
        return True

    def _call(
        self,
        token: str,
        method: str,
        payload: dict[str, Any],
        *,
        timeout_seconds: int = TELEGRAM_TIMEOUT_SECONDS,
    ) -> Any:
        """Gửi request tới Telegram và kiểm phản hồi thành công của Bot API.

        Args:
            token: Token xác thực dịch vụ; chỉ dùng cho request, không đưa vào phản hồi hoặc log.
            method: Tên method của API bên ngoài cần gọi.
            payload: Payload đã nhận hoặc chuẩn bị để chuyển sang bước xử lý tiếp theo.
            timeout_seconds: Thời gian chờ tối đa của HTTP request, tính bằng giây. Mặc định
                TELEGRAM_TIMEOUT_SECONDS.

        Returns:
            Giá trị result của Bot API; riêng editMessageText không thay đổi nội dung được coi là thành công
                và trả True.

        Raises:
            BusinessRuleError: Telegram từ chối yêu cầu.
        """
        try:
            response = self.session.post(self._url(token, method), json=payload, timeout=timeout_seconds)
            body = response.json()
        except (requests.RequestException, ValueError) as exc:
            logger.warning("Telegram %s lỗi kết nối: %s", method, type(exc).__name__)
            raise BusinessRuleError(
                "Không kết nối được Telegram.", code=NotificationErrorCode.TELEGRAM_UNAVAILABLE
            ) from exc
        if body.get("ok"):
            return body.get("result")
        if (
            method == "editMessageText"
            and "message is not modified" in str(body.get("description", "")).lower()
        ):
            return True
        if response.status_code in (HTTP_UNAUTHORIZED, HTTP_NOT_FOUND):
            raise BusinessRuleError(
                "Token bot không hợp lệ.", code=NotificationErrorCode.TELEGRAM_BOT_TOKEN_INVALID
            )
        raise BusinessRuleError("Telegram từ chối yêu cầu.", code=NotificationErrorCode.TELEGRAM_UNAVAILABLE)

    @staticmethod
    def _url(token: str, method: str) -> str:
        """Dựng URL Bot API từ token và tên method Telegram.

        Args:
            token: Token xác thực dịch vụ; chỉ dùng cho request, không đưa vào phản hồi hoặc log.
            method: Tên method của API bên ngoài cần gọi.

        Returns:
            URL Bot API chứa token và tên method; chỉ dùng nội bộ để gửi HTTP request.
        """
        return f"{TELEGRAM_API_BASE}/bot{token}/{method}"
