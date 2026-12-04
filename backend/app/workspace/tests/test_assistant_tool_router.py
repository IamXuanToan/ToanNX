"""Router chọn tool theo câu hỏi để model free không bị ngợp 40 schema."""

import pytest

from app.workspace.constants.assistant_tool_groups import CORE_TOOL_NAMES
from app.workspace.constants.assistant_tool_schemas import build_assistant_tool_schemas
from app.workspace.services.assistant_tool_router import AssistantToolRouter


def _names(schemas: list[dict]) -> set[str]:
    return {schema["function"]["name"] for schema in schemas}


class TestAssistantToolRouter:
    @pytest.mark.parametrize(
        "query,tool",
        [
            ("ngày cúng ông nội", "create_quick_reminder"),
            ("sinh nhật mẹ", "create_quick_reminder"),
            ("mua iPhone mới", "create_asset"),
            ("thêm Netflix", "create_subscription"),
            ("thu nhập YouTube", "create_finance_income"),
            ("mật khẩu gmail trong két sắt", "list_vault_items"),
            ("đổi tên hồ sơ của tôi", "update_my_profile"),
            ("đổi đường dẫn giữa trang", "update_page"),
            ("sửa mã QR", "update_qr_code"),
            ("tìm hóa đơn", "list_my_records"),
            ("góp ý khách gửi", "list_my_records"),
            ("mẫu email cá nhân", "list_my_records"),
        ],
    )
    def test_client_intents_keep_the_required_tool(self, query: str, tool: str) -> None:
        """Router không được loại công cụ cần thiết của các nhóm Client Portal."""
        selected = AssistantToolRouter().select(build_assistant_tool_schemas(), query)
        assert tool in _names(selected or [])

    def test_short_link_request_gets_link_tools_and_core_only(self) -> None:
        all_schemas = build_assistant_tool_schemas(is_owner=True)
        selected = AssistantToolRouter().select(all_schemas, "Tạo link rút gọn tới facebook")
        names = _names(selected or [])
        assert {"create_short_link", "update_short_link", "list_short_links"} <= names
        assert set(CORE_TOOL_NAMES) <= names
        assert "create_asset" not in names
        assert len(names) < len(all_schemas)

    def test_unknown_topic_keeps_all_tools(self) -> None:
        all_schemas = build_assistant_tool_schemas(is_owner=True)
        assert AssistantToolRouter().select(all_schemas, "ok cảm ơn nhé") == all_schemas

    def test_none_stays_none(self) -> None:
        assert AssistantToolRouter().select(None, "link") is None
