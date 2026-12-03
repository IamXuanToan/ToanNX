"""Test schema OpenAPI: sinh được, hợp lệ, không cảnh báo và đúng envelope chuẩn."""

from pathlib import Path
from typing import Any

import pytest
import yaml
from django.core.management import call_command


@pytest.fixture(scope="module")
def schema(tmp_path_factory: pytest.TempPathFactory) -> dict[str, Any]:
    """Sinh schema một lần cho cả module (fail nếu có warning/error).

    Args:
        tmp_path_factory: Factory cấp thư mục tạm của phiên pytest.

    Returns:
        Tài liệu OpenAPI đã validate và đọc từ YAML.
    """
    path: Path = tmp_path_factory.mktemp("openapi") / "schema.yaml"
    call_command("spectacular", "--validate", "--fail-on-warn", "--file", str(path))
    return yaml.safe_load(path.read_text(encoding="utf-8"))


def _json_schema(operation: dict[str, Any], status: str) -> dict[str, Any]:
    """Đọc schema response JSON của operation để kiểm envelope.

    Args:
        operation: Operation GET/POST/... trong tài liệu OpenAPI đã sinh.
        status: Mã HTTP dạng chuỗi.

    Returns:
        Schema dưới content application/json của response tương ứng.
    """
    return operation["responses"][status]["content"]["application/json"]["schema"]


class TestOpenApiSchema:
    """Schema phản ánh đúng contract API."""

    def test_rule_priority_matches_database_bounds(self, schema: dict[str, Any]) -> None:
        """Schema create/update phải công khai cùng biên integer được API kiểm.

        Args:
            schema: OpenAPI đã sinh và validate của hệ thống.
        """
        for name in ["ClassificationRuleValidateRequest", "PatchedClassificationRuleUpdateValidateRequest"]:
            field = schema["components"]["schemas"][name]["properties"]["priority"]
            assert field["minimum"] == -(2**31)
            assert field["maximum"] == 2**31 - 1

    @pytest.mark.parametrize(
        ("path", "mime"),
        [
            ("/api/v1/system/attachments/{id}/content", "application/octet-stream"),
            ("/api/v1/finance/incomes/export", "text/csv"),
            (
                "/api/v1/finance/reports/export",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            ),
            (
                "/api/v1/finance/reports/export",
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            ),
        ],
    )
    def test_binary_response_keeps_mime_and_has_no_json_envelope(
        self, schema: dict[str, Any], path: str, mime: str
    ) -> None:
        """Schema tệp phải là binary với đúng MIME, không giả dạng success/data/meta JSON.

        Args:
            schema: Tài liệu OpenAPI đã validate.
            path: Đường dẫn operation tải tệp.
            mime: Kiểu nội dung được endpoint công bố.
        """
        response_schema = schema["paths"][path]["get"]["responses"]["200"]["content"][mime]["schema"]
        assert response_schema == {"type": "string", "format": "binary"}

    def test_success_response_is_enveloped(self, schema: dict[str, Any]) -> None:
        """Response thành công dùng envelope chuẩn.

        Args:
            schema: Tài liệu OpenAPI đã validate.
        """
        body = _json_schema(schema["paths"]["/api/v1/system/auth/me"]["get"], "200")
        assert set(body["properties"]) == {"success", "data", "meta"}

    def test_attachment_access_probe_has_no_body(self, schema: dict[str, Any]) -> None:
        """Dò quyền có tham số boolean và response 204 không được bọc JSON hoặc binary.

        Args:
            schema: Tài liệu OpenAPI đã validate.
        """
        operation = schema["paths"]["/api/v1/system/attachments/{id}/content"]["get"]
        assert "content" not in operation["responses"]["204"]
        params = {param["name"]: param for param in operation["parameters"]}
        assert params["check_access"]["schema"]["type"] == "boolean"
        assert params["stream"]["schema"]["type"] == "boolean"

    def test_personal_short_link_stats_is_an_object_without_pagination(self, schema: dict[str, Any]) -> None:
        """Action thống kê trả một object trong envelope, không bị mô tả thành danh sách phân trang.

        Args:
            schema: Tài liệu OpenAPI đã validate.
        """
        body = _json_schema(schema["paths"]["/api/v1/utilities/short-links/stats"]["get"], "200")
        assert set(body["properties"]) == {"success", "data", "meta"}
        assert body["properties"]["data"]["$ref"].endswith("/ShortLinkStatsResponse")
        assert "pagination" not in body["properties"]["meta"].get("properties", {})

    def test_paginated_list_has_pagination_meta(self, schema: dict[str, Any]) -> None:
        """Danh sách phân trang công bố meta.pagination.

        Args:
            schema: Tài liệu OpenAPI đã validate.
        """
        ref = _json_schema(schema["paths"]["/api/v1/system/users"]["get"], "200")["$ref"]
        component = schema["components"]["schemas"][ref.rsplit("/", 1)[-1]]
        assert "pagination" in component["properties"]["meta"]["properties"]

    def test_request_body_uses_validate_serializer(self, schema: dict[str, Any]) -> None:
        """Body request trỏ vào serializer validate thay vì serializer response.

        Args:
            schema: Tài liệu OpenAPI đã validate.
        """
        operation = schema["paths"]["/api/v1/system/users"]["post"]
        ref = operation["requestBody"]["content"]["application/json"]["schema"]["$ref"]
        assert ref.endswith("/UserCreateValidateRequest")

    def test_cookie_and_bearer_security(self, schema: dict[str, Any]) -> None:
        """Endpoint xác thực chấp nhận hai cơ chế cookie và bearer độc lập.

        Args:
            schema: Tài liệu OpenAPI đã validate.
        """
        assert set(schema["components"]["securitySchemes"]) == {"cookieJwt", "bearerJwt"}
        assert schema["paths"]["/api/v1/system/users"]["get"]["security"] == [
            {"cookieJwt": []},
            {"bearerJwt": []},
        ]
