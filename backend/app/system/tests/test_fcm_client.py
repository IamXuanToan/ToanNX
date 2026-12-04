"""FcmClient: làm mới access token có timeout; lỗi Google Auth là lỗi tạm (thử lại sau), không treo."""

from typing import Any
from unittest.mock import MagicMock, patch

import pytest
from google.auth.exceptions import TransportError

from app.system.constants.notification_error_code import NotificationErrorCode
from app.system.services import fcm_client as module
from app.system.services.fcm_client import FcmClient


@pytest.fixture(autouse=True)
def _firebase(settings: Any) -> None:
    """Cấu hình Firebase giả và bỏ cache credential giữa các test.

    Args:
        settings: Cấu hình Django trong test, không dùng khóa thật.
    """
    settings.FIREBASE_PROJECT_ID = "p"
    settings.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64 = "e30="
    module._credentials.clear()


def _credentials(refresh: Any) -> MagicMock:
    """Tạo credential giả để quan sát callback refresh.

    Args:
        refresh: Callback chạy thay thao tác OAuth thật.

    Returns:
        Credential chưa valid, có token giả và side effect refresh tương ứng.
    """
    credentials = MagicMock(valid=False, token="t")
    credentials.refresh.side_effect = refresh
    return credentials


def test_refresh_uses_timeout() -> None:
    """Transport refresh OAuth nhận timeout provider thay mặc định 120 giây."""
    seen: dict[str, Any] = {}

    def refresh(request: Any) -> None:
        """Ghi timeout của transport được truyền vào refresh.

        Args:
            request: Partial GoogleAuthRequest chứa timeout đã cấu hình.
        """
        seen["timeout"] = request.keywords["timeout"]

    session = MagicMock()
    session.post.return_value.ok = True
    session.post.return_value.json.return_value = {"name": "m1"}
    with patch.object(
        module.service_account.Credentials, "from_service_account_info", return_value=_credentials(refresh)
    ):
        result = FcmClient(session).send("token", {"title": "x"})
    assert result.ok and seen["timeout"] == module.NOTIFICATION_PROVIDER_TIMEOUT_SECONDS


def test_auth_transport_error_is_temporary() -> None:
    """Lỗi OAuth tạm không bị phân loại thành token thiết bị hỏng."""

    def refresh(request: Any) -> None:
        """Giả lập transport OAuth hết hạn chờ.

        Args:
            request: Transport được cấp cho Google Auth, không thực hiện request thật.

        Raises:
            TransportError: Lỗi tạm dùng để kiểm retry.
        """
        raise TransportError("timeout")

    with patch.object(
        module.service_account.Credentials, "from_service_account_info", return_value=_credentials(refresh)
    ):
        result = FcmClient(MagicMock()).send("token", {"title": "x"})
    assert not result.ok and not result.permanent and result.error_code == "PUSH_UNAVAILABLE"


@pytest.mark.parametrize("payload", [[], None, {}, {"name": 7}])
def test_malformed_success_is_retryable(payload: Any) -> None:
    """Payload thành công không đúng contract không được coi là đã gửi.

    Args:
        payload: Các dạng JSON thiếu message ID hợp lệ.
    """
    session = MagicMock()
    session.post.return_value.ok = True
    session.post.return_value.json.return_value = payload
    with patch.object(FcmClient, "_access_token", return_value="qa-access"):
        result = FcmClient(session).send("qa-token", {"title": "x"})
    assert not result.ok and not result.permanent
    assert result.error_code == NotificationErrorCode.PUSH_UNAVAILABLE


@pytest.mark.parametrize("payload", [[], None, {"error": None}, {"error": {"details": None}}])
def test_malformed_error_is_classified_without_raising(payload: Any) -> None:
    """Lỗi server sai cấu trúc vẫn là lỗi tạm, không làm vỡ lượt dispatch.

    Args:
        payload: JSON ngoài contract error của Google.
    """
    session = MagicMock()
    session.post.return_value.ok = False
    session.post.return_value.status_code = 503
    session.post.return_value.json.return_value = payload
    with patch.object(FcmClient, "_access_token", return_value="qa-access"):
        result = FcmClient(session).send("qa-token", {"title": "x"})
    assert result.error_code == NotificationErrorCode.PUSH_UNAVAILABLE and not result.permanent


def test_bad_message_argument_is_not_an_invalid_device_token() -> None:
    """INVALID_ARGUMENT từ BadRequest nói payload sai, không chứng minh token thiết bị hết hạn."""
    session = MagicMock()
    response = session.post.return_value
    response.ok = False
    response.status_code = 400
    response.json.return_value = {
        "error": {
            "status": "INVALID_ARGUMENT",
            "details": [
                {
                    "@type": "type.googleapis.com/google.rpc.BadRequest",
                    "fieldViolations": [{"field": "message.data", "description": "Invalid data"}],
                }
            ],
        }
    }
    with patch.object(FcmClient, "_access_token", return_value="qa-access"):
        result = FcmClient(session).send("qa-token", {"title": "x"})
    assert result.permanent and result.error_code == "FCM_400"


@pytest.mark.parametrize("code", ["UNREGISTERED", "SENDER_ID_MISMATCH"])
def test_confirmed_token_errors_are_permanent(code: str) -> None:
    """Mã FcmError rõ ràng vẫn nhận diện token không còn hợp lệ.

    Args:
        code: Mã FCM dành riêng cho token hết hạn/sai sender.
    """
    session = MagicMock()
    response = session.post.return_value
    response.ok = False
    response.status_code = 404
    response.json.return_value = {
        "error": {
            "status": "NOT_FOUND",
            "details": [{"@type": "type.googleapis.com/google.firebase.fcm.v1.FcmError", "errorCode": code}],
        }
    }
    with patch.object(FcmClient, "_access_token", return_value="qa-access"):
        result = FcmClient(session).send("qa-token", {"title": "x"})
    assert result.error_code == NotificationErrorCode.PUSH_TOKEN_INVALID and result.permanent
    response.close.assert_called_once()


def test_invalid_success_json_is_retryable_and_closed() -> None:
    """Body JSON hỏng được retry, response vẫn đóng và không rò ngoại lệ decode."""
    session = MagicMock()
    response = session.post.return_value
    response.ok = True
    response.json.side_effect = ValueError("Invalid JSON")
    with patch.object(FcmClient, "_access_token", return_value="qa-access"):
        result = FcmClient(session).send("qa-token", {"title": "x"})
    assert result.error_code == NotificationErrorCode.PUSH_UNAVAILABLE and not result.permanent
    response.close.assert_called_once()


@pytest.mark.parametrize("encoded", ["W10=", "bnVsbA==", "!!!"])
def test_malformed_service_account_does_not_call_provider(settings: Any, encoded: str) -> None:
    """Cấu hình credential sai kiểu/JSON được phân loại an toàn trước request gửi.

    Args:
        settings: Cấu hình Django riêng của test.
        encoded: Base64 của list/null hoặc dữ liệu hỏng, không chứa khóa thật.
    """
    settings.FIREBASE_SERVICE_ACCOUNT_JSON_BASE64 = encoded
    session = MagicMock()
    result = FcmClient(session).send("qa-token", {"title": "x"})
    assert result.error_code == NotificationErrorCode.PUSH_UNAVAILABLE and not result.permanent
    session.post.assert_not_called()
