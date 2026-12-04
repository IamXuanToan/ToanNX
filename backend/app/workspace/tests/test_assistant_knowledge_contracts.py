"""Tri thức theo contract bao phủ tool và tài nguyên, không bịa trường hoặc bỏ đoạn liên quan."""

from unittest.mock import Mock

import pytest
from rest_framework import serializers

from app.workspace.constants.assistant_record_resources import ASSISTANT_RECORD_RESOURCES
from app.workspace.constants.assistant_tool_permissions import ALL_TOOL_NAMES
from app.workspace.constants.workspace_defaults import ASSISTANT_KNOWLEDGE_PROMPT_MAX_CHARS
from app.workspace.services.assistant_knowledge_contract_builder import AssistantKnowledgeContractBuilder
from app.workspace.services.assistant_knowledge_service import AssistantKnowledgeService


def test_every_callable_tool_has_knowledge_from_its_real_schema() -> None:
    """Cả tool đọc, ghi, hồ sơ và tool chung phải có hướng dẫn tự sinh theo tên thật."""
    chunks = AssistantKnowledgeContractBuilder().tool_chunks()
    assert {item["source"].removeprefix("tool:") for item in chunks} == set(ALL_TOOL_NAMES)
    reminder = next(row["content"] for row in chunks if row["source"] == "tool:create_quick_reminder")
    assert "lunar_day" in reminder
    assert "maximum=30" in reminder
    assert "LUNAR=Âm lịch Việt Nam" in reminder
    assert "YEARLY" in reminder
    assert "không tự điền" in reminder


@pytest.mark.parametrize("key", tuple(ASSISTANT_RECORD_RESOURCES))
def test_resource_knowledge_matches_writable_api_fields(key: str) -> None:
    """Mọi tài nguyên khai trong registry được mô tả bằng đúng serializer API."""
    service = AssistantKnowledgeService()
    row = next(item for item in service.load_sources() if item["source"] == f"resource:{key}")
    resource = ASSISTANT_RECORD_RESOURCES[key]
    if resource.update_serializer is None:
        assert "Không sửa qua chat" in row["content"]
    else:
        for name, field in resource.update_serializer().fields.items():
            if not field.read_only:
                assert f"- {name}:" in row["content"]


def test_serializer_knowledge_excludes_readonly_and_preserves_enum_bounds() -> None:
    """Chỉ công bố trường ghi được cùng mã enum; không đưa default vào tri thức."""
    serializer = Mock(
        fields={
            "id": serializers.UUIDField(read_only=True),
            "status": serializers.ChoiceField(choices=[("OPEN", "Mới"), ("DONE", "Xong")]),
            "days": serializers.IntegerField(min_value=0, max_value=365),
        }
    )
    text = "\n".join(AssistantKnowledgeContractBuilder().serializer_fields(serializer))
    assert "- id:" not in text
    assert "OPEN=Mới" in text and "DONE=Xong" in text
    assert "min_value=0" in text and "max_value=365" in text


def test_long_first_chunk_cannot_starve_other_retrieved_guides() -> None:
    """Các đoạn được chọn đều có chỗ trong prompt dù đoạn đầu dài hơn toàn ngân sách."""
    service = AssistantKnowledgeService()
    service.search = Mock(
        return_value=[
            {"heading": name, "content": name + " x" * ASSISTANT_KNOWLEDGE_PROMPT_MAX_CHARS}
            for name in ("Nhắc việc", "Sửa tiếp bản ghi", "Ngày âm")
        ]
    )
    prompt = service.prompt_block("17 tháng 1 âm lịch")
    assert all(f"[{name}]" in prompt for name in ("Nhắc việc", "Sửa tiếp bản ghi", "Ngày âm"))
    body = prompt.split(":\n", 1)[1]
    assert len(body) <= ASSISTANT_KNOWLEDGE_PROMPT_MAX_CHARS


def test_prompt_keeps_relevant_field_near_end_of_long_contract() -> None:
    """Không cắt mất ràng buộc field cần hỏi chỉ vì field nằm sau nhiều field khác trong schema."""
    service = AssistantKnowledgeService()
    content = "Hợp đồng cập nhật chứng từ.\n" + "\n".join(
        f"- field_{index}: trường khác không liên quan có nội dung dài để mô phỏng metadata."
        for index in range(70)
    )
    content += "\n- attachment_ids: danh sách thay thế toàn bộ file, không phải thêm nối."
    service.search = Mock(return_value=[{"heading": "Công cụ cập nhật hóa đơn", "content": content}])
    prompt = service.prompt_block("attachment_ids thay thế toàn bộ file hay thêm nối")
    assert "- attachment_ids:" in prompt
    assert "không phải thêm nối" in prompt
    assert len(prompt.split(":\n", 1)[1]) <= ASSISTANT_KNOWLEDGE_PROMPT_MAX_CHARS


def test_excerpt_keeps_condition_and_negation_in_same_paragraph() -> None:
    """Chọn văn xuôi theo đoạn đầy đủ để không tách hành động ra khỏi điều kiện phủ định."""
    service = AssistantKnowledgeService()
    relevant = "Auto renew chỉ ghi nhận trạng thái.\nKhông hủy thuê bao tại nhà cung cấp."
    chunk = {
        "source": "dich-vu-dinh-ky.md",
        "heading": "Dịch vụ tự gia hạn",
        "content": "Dịch vụ\n" + "Đoạn khác.\n\n" * 120 + relevant,
    }
    excerpt = service._prompt_excerpt(chunk, "auto renew nhà cung cấp", 300)
    assert relevant in excerpt
    assert len(excerpt) <= 300
