"""Sinh tri thức thao tác từ schema tool và serializer API, không đọc bản ghi người dùng."""

from typing import Any

from app.workspace.constants.assistant_tool_schemas import build_assistant_tool_schemas
from app.workspace.services.assistant_tool_spec_builder import AssistantToolSpecBuilder


class AssistantKnowledgeContractBuilder:
    """Mô tả đúng tham số, enum và giới hạn mà công cụ thực sự nhận."""

    def __init__(self, spec_builder: AssistantToolSpecBuilder | None = None) -> None:
        """Khai báo bộ làm giàu schema bằng metadata model.

        Args:
            spec_builder: Bộ dựng spec dùng chung với engine; None dùng mặc định.
        """
        self.spec_builder = spec_builder or AssistantToolSpecBuilder()

    def tool_chunks(self) -> list[dict[str, str]]:
        """Sinh một đoạn hợp đồng cho mỗi tool, kể cả tool đọc không gắn model.

        Returns:
            Các đoạn chỉ chứa metadata công khai; không chứa giá trị hay quyền thực tế của user.
        """
        schemas = self.spec_builder.enrich_schemas(build_assistant_tool_schemas())
        chunks = []
        for schema in schemas:
            function = schema["function"]
            name = function["name"]
            params = function["parameters"]
            required = set(params.get("required", []))
            lines = [function["description"], "Chỉ truyền các tham số được liệt kê dưới đây:"]
            for key, field in params.get("properties", {}).items():
                mode = "bắt buộc" if key in required else "tùy chọn"
                lines.append(f"- {key} ({mode}): {self._schema_text(field)}")
            if not params.get("properties"):
                lines.append("Không nhận tham số.")
            lines.append("Quyền và chủ sở hữu luôn được kiểm bằng code; tri thức không cấp thêm quyền.")
            chunks.append(
                {"source": f"tool:{name}", "heading": f"Công cụ {name}", "content": "\n".join(lines)}
            )
        return chunks

    def serializer_fields(self, serializer: Any) -> list[str]:
        """Đọc trường ghi được từ serializer validate thật, bỏ field chỉ đọc.

        Args:
            serializer: Instance serializer cập nhật của tài nguyên Portal.

        Returns:
            Mô tả tên trường, kiểu, lựa chọn, giới hạn và khả năng nhận giá trị rỗng.
        """
        lines = []
        for name, field in serializer.fields.items():
            if field.read_only:
                continue
            details = [type(field).__name__]
            if field.label:
                details.append(str(field.label))
            if field.help_text:
                details.append(str(field.help_text))
            choices = getattr(field, "choices", None)
            if choices:
                details.append("Giá trị: " + ", ".join(f"{key}={label}" for key, label in choices.items()))
            for attr in (
                "min_value",
                "max_value",
                "min_length",
                "max_length",
                "max_digits",
                "decimal_places",
            ):
                value = getattr(field, attr, None)
                if value is not None:
                    details.append(f"{attr}={value}")
            if field.allow_null:
                details.append("nhận null")
            if getattr(field, "allow_blank", False):
                details.append("nhận chuỗi rỗng")
            child = getattr(field, "child", None)
            if child is not None:
                details.append(f"phần tử: {type(child).__name__}")
            lines.append(f"- {name}: {'; '.join(details)}.")
        return lines

    def _schema_text(self, field: dict[str, Any]) -> str:
        """Đọc ràng buộc JSON Schema mà không suy diễn default hay đọc dữ liệu DB.

        Args:
            field: Schema tham số tool đã làm giàu từ metadata.

        Returns:
            Mô tả kiểu dữ liệu, enum, giới hạn và kiểu phần tử nếu là mảng.
        """
        parts = [str(field.get("type", "object"))]
        if field.get("description"):
            parts.append(str(field["description"]))
        if "enum" in field:
            parts.append("enum=" + ", ".join(str(value) for value in field["enum"]))
        for key in ("minimum", "maximum", "minLength", "maxLength", "minItems", "maxItems", "format"):
            if key in field:
                parts.append(f"{key}={field[key]}")
        if isinstance(field.get("items"), dict):
            parts.append("phần tử: " + self._schema_text(field["items"]))
        return "; ".join(parts)
