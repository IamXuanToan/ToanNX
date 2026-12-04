"""Client Firebase Cloud Messaging HTTP v1: lấy access token từ service account (`google-auth`), gửi tin
`data` tới một token trình duyệt. Service worker của FE tự hiển thị popup (không cần SDK Firebase
trong SW)."""

import base64
import functools
import json
import logging
import threading
from typing import Any

import requests
from django.conf import settings
from google.auth.exceptions import GoogleAuthError
from google.auth.transport.requests import Request as GoogleAuthRequest
from google.oauth2 import service_account

from app.system.constants.notification_defaults import (
    FCM_SCOPE,
    FCM_SEND_URL,
    NOTIFICATION_PROVIDER_TIMEOUT_SECONDS,
)
from app.system.constants.notification_error_code import NotificationErrorCode
from app.system.types.push_send_result import PushSendResult

logger = logging.getLogger(__name__)
# Mã lỗi FCM nghĩa là token không còn dùng được → tắt thiết bị, không thử lại.
INVALID_TOKEN_ERRORS = frozenset({"UNREGISTERED", "SENDER_ID_MISMATCH"})
HTTP_TOO_MANY = 429
HTTP_SERVER_ERROR = 500

_lock = threading.Lock()
_credentials: dict[str, Any] = {}


class FcmClient:
    """Thiếu `FIREBASE_PROJECT_ID` hoặc service account thì coi như chưa cấu hình (kênh PUSH bị ẩn)."""

    def __init__(self, session: requests.Session | None = None) -> None:
        """Khởi tạo transport dùng lại giữa các lần gửi.

        Args:
            session: Session tùy chọn để kiểm thử hoặc quản lý connection pool.
        """
        self.session = session or requests.Session()

    def is_configured(self) -> bool:
        """Kiểm biến công khai và service account, không kết nối ra ngoài.

        Returns:
            True khi đã đặt đủ hai biến cấu hình bắt buộc.
        """
        return bool(settings.FIREBASE_PROJECT_ID and settings.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64)

    def send(self, token: str, data: dict[str, str]) -> PushSendResult:
        """Gửi tin data-only (mọi giá trị là chuỗi) tới một token.

        Args:
            token: Token FCM của trình duyệt.
            data: Nội dung cho service worker (title, body, link, level, notification_id...).

        Returns:
            Kết quả; lỗi tạm (mạng, 429, 5xx) không `permanent`.
        """
        if not self.is_configured():
            return PushSendResult(
                ok=False, error_code=NotificationErrorCode.PUSH_NOT_CONFIGURED, permanent=True
            )
        try:
            access_token = self._access_token()
            response = self.session.post(
                FCM_SEND_URL.format(project_id=settings.FIREBASE_PROJECT_ID),
                headers={"Authorization": f"Bearer {access_token}"},
                json={"message": {"token": token, "data": data, "webpush": {"headers": {"Urgency": "high"}}}},
                timeout=NOTIFICATION_PROVIDER_TIMEOUT_SECONDS,
            )
        except (requests.RequestException, GoogleAuthError, ValueError) as exc:
            logger.warning("FCM lỗi kết nối: %s", type(exc).__name__)
            return PushSendResult(ok=False, error_code=NotificationErrorCode.PUSH_UNAVAILABLE)
        try:
            if response.ok:
                name = self._response_data(response).get("name")
                if isinstance(name, str) and name.strip():
                    return PushSendResult(ok=True, message_id=name)
                return PushSendResult(ok=False, error_code=NotificationErrorCode.PUSH_UNAVAILABLE)
            return self._error(response)
        finally:
            response.close()

    def _response_data(self, response: requests.Response) -> dict[str, Any]:
        """Đọc object JSON an toàn, không để phản hồi ngoài contract làm vỡ dispatch.

        Args:
            response: Response đã tải từ nhà cung cấp.

        Returns:
            Object JSON hoặc dict rỗng khi body không phải JSON/object hợp lệ.
        """
        try:
            data = response.json()
        except ValueError:
            return {}
        return data if isinstance(data, dict) else {}

    def _error(self, response: requests.Response) -> PushSendResult:
        """Phân loại lỗi của lần gửi, chỉ mã token rõ ràng mới vô hiệu hóa thiết bị.

        Args:
            response: HTTP lỗi; body có thể không đúng cấu trúc Google.

        Returns:
            Lỗi tạm cho 429/5xx, lỗi lần gửi cho 4xx hoặc mã token không hợp lệ.
        """
        raw_error = self._response_data(response).get("error")
        error = raw_error if isinstance(raw_error, dict) else {}
        raw_details = error.get("details")
        details = raw_details if isinstance(raw_details, list) else []
        codes = {
            str(detail.get("errorCode", ""))
            for detail in details
            if isinstance(detail, dict)
            and detail.get("@type") == "type.googleapis.com/google.firebase.fcm.v1.FcmError"
        }
        codes.add(str(error.get("status", "")))
        # INVALID_ARGUMENT cũng có thể là payload quá lớn/sai field, không chứng minh token hỏng.
        if codes & INVALID_TOKEN_ERRORS:
            return PushSendResult(
                ok=False, error_code=NotificationErrorCode.PUSH_TOKEN_INVALID, permanent=True
            )
        if response.status_code == HTTP_TOO_MANY or response.status_code >= HTTP_SERVER_ERROR:
            return PushSendResult(ok=False, error_code=NotificationErrorCode.PUSH_UNAVAILABLE)
        return PushSendResult(ok=False, error_code=f"FCM_{response.status_code}", permanent=True)

    def _access_token(self) -> str:
        """Access token OAuth2 dùng lại tới gần hết hạn (google-auth tự biết khi nào cần làm mới).

        Làm mới có timeout như lần gửi (mặc định của google-auth là 120 giây, đủ làm treo một lượt gửi).

        Returns:
            Access token của service account được cache trong tiến trình.

        Raises:
            GoogleAuthError: Khi lấy/làm mới credential thất bại.
            ValueError: Khi JSON/cấu hình service account không hợp lệ.
        """
        with _lock:
            credentials = _credentials.get("value")
            if credentials is None:
                info = json.loads(base64.b64decode(settings.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64))
                if not isinstance(info, dict):
                    raise ValueError("Service account phải là một object JSON.")
                credentials = service_account.Credentials.from_service_account_info(info, scopes=[FCM_SCOPE])
                _credentials["value"] = credentials
            if not credentials.valid:
                transport = GoogleAuthRequest(self.session)
                credentials.refresh(
                    functools.partial(transport, timeout=NOTIFICATION_PROVIDER_TIMEOUT_SECONDS)
                )
            return str(credentials.token)
