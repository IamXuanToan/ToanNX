"""Kiểm ranh giới response AI, đóng stream và deadline bằng transport giả lập."""

from typing import Any
from unittest.mock import Mock, patch

import pytest

from app.system.constants.setting_key import SettingKey
from app.workspace.services.xkiro_client import XkiroClient
from app.workspace.tests.helpers.assistant_models import model_catalog


@pytest.fixture
def client(settings: Any) -> XkiroClient:
    """Tạo client không gọi DB, Redis hoặc nhà cung cấp thật."""
    settings.XKIRO_API_BASE = "https://ai.example.test/v1"
    settings.XKIRO_API_KEY = "test-key"
    settings.XKIRO_TIMEOUT_SECONDS = 5
    cache = Mock(enabled=False)
    config = Mock()
    config.get_setting_value.side_effect = lambda key, default=None: (
        model_catalog("primary", "backup") if key == SettingKey.WORKSPACE_AI_MODELS else 5
    )
    return XkiroClient(session=Mock(), cache_service=cache, setting_service=config)


def response(payload: Any, status: int = 200) -> Mock:
    """Dựng response đóng được để kiểm resource khi fallback hoặc đọc xong.

    Args:
        payload: Dữ liệu response.json trả về, có thể sai contract.
        status: Mã HTTP của lượt gọi.

    Returns:
        Mock response độc lập cho mỗi lượt gọi.
    """
    result = Mock(status_code=status, headers={"content-type": "application/json"})
    result.json.return_value = payload
    return result


def success() -> Mock:
    """Response thành công của model dự phòng dùng chung giữa các ca."""
    return response(
        {"model": "backup", "choices": [{"message": {"role": "assistant", "content": "Đã trả lời"}}]}
    )


@pytest.mark.parametrize("payload", [None, [], 7, {"choices": {"x": 1}}, {"choices": "invalid"}])
def test_malformed_provider_response_falls_back_without_crashing(client: XkiroClient, payload: Any) -> None:
    """Response sai cấu trúc phải chuyển model theo cơ chế có sẵn thay vì làm request 500."""
    bad, good = response(payload), success()
    client.session.post.side_effect = [bad, good]
    result = client.chat_completion([{"role": "user", "content": "Chào"}])
    assert result["ok"] is True
    assert result["model"] == "backup"
    assert client.session.post.call_count == 2
    bad.close.assert_called_once()
    good.close.assert_called_once()


@pytest.mark.parametrize("usage", [{"total_tokens": "invalid"}, {"total_tokens": float("inf")}, [1], 5])
def test_invalid_usage_does_not_discard_valid_reply(client: XkiroClient, usage: Any) -> None:
    """Thống kê token lỗi không được làm mất nội dung AI hợp lệ."""
    item = response({"choices": [{"message": {"content": "Nội dung hợp lệ"}}], "usage": usage})
    client.session.post.return_value = item
    result = client.chat_completion([{"role": "user", "content": "Chào"}])
    assert result["ok"] is True
    assert result["message"]["content"] == "Nội dung hợp lệ"
    assert result["tokens"] == 0
    item.close.assert_called_once()


def test_stream_error_response_is_closed_before_model_fallback(client: XkiroClient) -> None:
    """HTTP 429 khi dùng stream phải nhả response trước khi thử model kế tiếp."""
    bad, good = response({}, 429), success()
    client.session.post.side_effect = [bad, good]
    assert client.chat_completion([{"role": "user", "content": "Chào"}], stream=True)["ok"]
    bad.close.assert_called_once()
    good.close.assert_called_once()


def test_bad_sse_usage_and_choices_do_not_crash_stream(client: XkiroClient) -> None:
    """Bỏ chunk sai cấu trúc và thống kê hỏng, vẫn đọc các delta hợp lệ tiếp theo."""
    item = response({})
    item.headers = {"content-type": "text/event-stream"}
    item.iter_lines.return_value = [
        b'data: {"choices":{"invalid":true}}',
        b'data: {"usage":{"total_tokens":"invalid"}}',
        b'data: {"choices":[{"delta":{"content":"Hello"}}]}',
        b"data: [DONE]",
    ]
    client.session.post.return_value = item
    result = client.chat_completion([{"role": "user", "content": "Chào"}], stream=True)
    assert result["ok"] is True
    assert result["message"]["content"] == "Hello"
    assert result["tokens"] == 0
    item.close.assert_called_once()


@pytest.mark.parametrize("deadline", [0.0, 1.0])
def test_expired_deadline_does_not_start_first_request(client: XkiroClient, deadline: float) -> None:
    """Deadline đã hết, kể cả 0, không được tự cấp thêm thời gian để gọi model."""
    result = client.chat_completion([{"role": "user", "content": "Chào"}], deadline_monotonic=deadline)
    assert result["ok"] is False
    client.session.post.assert_not_called()


def test_first_request_does_not_extend_fractional_remaining_budget(client: XkiroClient) -> None:
    """Ngân sách còn dưới một giây không được nâng lên tối thiểu một giây ở lượt đầu."""
    client.session.post.return_value = success()
    with patch("app.workspace.services.xkiro_client.time.monotonic", return_value=10.0):
        assert client.chat_completion([], deadline_monotonic=10.25)["ok"]
    assert client.session.post.call_args.kwargs["timeout"] == 0.25


def test_json_tool_calls_survive_response_normalization(client: XkiroClient) -> None:
    """Siết response hỏng vẫn giữ tool_calls hợp lệ kể cả message.content là null."""
    tool_calls = [
        {"id": "call-1", "type": "function", "function": {"name": "list_my_records", "arguments": "{}"}}
    ]
    client.session.post.return_value = response(
        {"choices": [{"message": {"content": None, "tool_calls": tool_calls}}]}
    )
    result = client.chat_completion([])
    assert result["ok"] is True
    assert result["message"]["tool_calls"] == tool_calls
    assert result["message"]["content"] == ""
