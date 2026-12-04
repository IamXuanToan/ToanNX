"""Assertion dùng chung cho API test (tên không bắt đầu bằng Test để pytest không thu thập)."""

import json
from typing import Any

from rest_framework.response import Response

SENSITIVE_KEYS = {"password", "token_hash", "refresh_token", "access_token", "secret"}


class BaseApiTestCase:
    """Mixin assertion cho response chuẩn của API."""

    @staticmethod
    def assert_success(response: Response, status: int = 200) -> Any:
        """Response thành công đúng định dạng; trả về `data`.

        Args:
            response: Response API cần kiểm status, envelope và dữ liệu.
            status: HTTP status kỳ vọng của phản hồi test. Mặc định 200.

        Returns:
            Khối data của phản hồi thành công đã được kiểm status, success và request_id.

        Raises:
            AssertionError: Kết quả thực tế không khớp điều kiện kỳ vọng của helper test.
        """
        assert response.status_code == status, response.content
        body = json.loads(response.content)
        assert body["success"] is True
        assert body["meta"]["request_id"]
        return body["data"]

    @staticmethod
    def assert_error(response: Response, status: int, code: str | None = None) -> dict[str, Any]:
        """Response lỗi đúng định dạng, không lộ traceback; trả về khối `error`.

        Args:
            response: Response API cần kiểm status, envelope và dữ liệu.
            status: HTTP status kỳ vọng của phản hồi test.
            code: Mã định danh hoặc mã xác minh cần đối chiếu. Mặc định None.

        Returns:
            Dict error của phản hồi lỗi đã kiểm status, mã lỗi tùy chọn và không có traceback.

        Raises:
            AssertionError: Kết quả thực tế không khớp điều kiện kỳ vọng của helper test.
        """
        assert response.status_code == status, response.content
        body = json.loads(response.content)
        assert body["success"] is False
        error = body["error"]
        assert error["request_id"]
        assert "traceback" not in json.dumps(body).lower()
        if code is not None:
            assert error["code"] == code, error
        return dict(error)

    @staticmethod
    def assert_paginated(response: Response) -> tuple[list[Any], dict[str, int]]:
        """Response phân trang; trả về (items, pagination).

        Args:
            response: Response API cần kiểm status, envelope và dữ liệu.

        Returns:
            Tuple (danh sách data, metadata pagination) đã được kiểm đủ các trường phân trang.

        Raises:
            AssertionError: Kết quả thực tế không khớp điều kiện kỳ vọng của helper test.
        """
        assert response.status_code == 200, response.content
        body = json.loads(response.content)
        pagination = body["meta"]["pagination"]
        assert set(pagination) == {"page", "page_size", "total", "total_pages"}
        return body["data"], pagination

    def assert_unauthorized(self, response: Response, code: str | None = None) -> None:
        """Kiểm phản hồi 401 theo envelope lỗi API và mã lỗi kỳ vọng khi có.

        Args:
            response: Response API cần kiểm status, envelope và dữ liệu.
            code: Mã định danh hoặc mã xác minh cần đối chiếu. Mặc định None.
        """
        self.assert_error(response, 401, code)

    def assert_forbidden(self, response: Response, code: str | None = None) -> None:
        """Kiểm phản hồi 403 theo envelope lỗi API và mã lỗi kỳ vọng khi có.

        Args:
            response: Response API cần kiểm status, envelope và dữ liệu.
            code: Mã định danh hoặc mã xác minh cần đối chiếu. Mặc định None.
        """
        self.assert_error(response, 403, code)

    @staticmethod
    def assert_no_sensitive_data(response: Response) -> None:
        """Body không chứa khóa nhạy cảm ở bất kỳ cấp nào.

        Args:
            response: Response API cần kiểm status, envelope và dữ liệu.
        """

        def walk(value: Any) -> None:
            """Duyệt JSON phản hồi để khẳng định không có khóa nhạy cảm ở mọi cấp.

            Args:
                value: Giá trị trường hoặc biểu thức cần kiểm tra và chuyển đổi.

            Raises:
                AssertionError: Kết quả thực tế không khớp điều kiện kỳ vọng của helper test.
            """
            if isinstance(value, dict):
                for key, item in value.items():
                    assert key not in SENSITIVE_KEYS, f"Lộ khóa nhạy cảm: {key}"
                    walk(item)
            elif isinstance(value, list):
                for item in value:
                    walk(item)

        walk(json.loads(response.content))
