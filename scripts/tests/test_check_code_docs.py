"""Kiểm hồi quy bộ kiểm docstring mà không đọc hoặc thực thi code ứng dụng."""

import importlib.util
import unittest
from pathlib import Path

SPEC = importlib.util.spec_from_file_location(
    "check_code_docs", Path(__file__).resolve().parents[1] / "check-code-docs.py"
)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError("Không nạp được module kiểm docstring để chạy test.")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class TestCodeDocs(unittest.TestCase):
    """Bao phủ private helper, section hợp đồng và scope của hàm lồng."""

    def test_private_helper_needs_complete_contract(self):
        """Một dòng mô tả không thay thế được Args/Returns/Raises của validator."""
        findings = MODULE.check_python_source(
            'def _color(key: str, raw: object) -> str:\n    """Kiểm màu."""\n    raise ValueError(key)\n',
            "validator.py",
        )
        self.assertEqual(findings[0]["symbol"], "_color")
        self.assertIn("Args: key", findings[0]["missing"])
        self.assertIn("Args: raw", findings[0]["missing"])
        self.assertIn("Returns:", findings[0]["missing"])
        self.assertIn("Raises:", findings[0]["missing"])

    def test_google_style_is_accepted(self):
        """Docstring đủ tham số keyword-only, kết quả và lỗi phải đạt."""
        source = '''def _color(key: str, *, raw: object) -> str:
    """Kiểm tra mã màu.

    Args:
        key: Tên token gắn lỗi.
        raw: Màu chưa kiểm tra.

    Returns:
        Mã màu đã chuẩn hóa.

    Raises:
        ValueError: Màu không hợp lệ.
    """
    if not raw:
        raise ValueError(key)
    return str(raw)
'''
        self.assertEqual(MODULE.check_python_source(source, "validator.py"), [])

    def test_nested_return_does_not_require_outer_returns(self):
        """Hàm ngoài trả None không nhận nhầm kết quả của helper lồng."""
        source = '''def run():
    """Chạy thao tác không trả dữ liệu."""
    def read() -> str:
        """Đọc giá trị.

        Returns:
            Giá trị hiện tại.
        """
        return "ok"
    read()
'''
        self.assertEqual(MODULE.check_python_source(source, "worker.py"), [])

    def test_generator_requires_yields(self):
        """Generator dùng Yields thay vì chấp nhận Returns không đúng hợp đồng."""
        findings = MODULE.check_python_source(
            'def values():\n    """Sinh dữ liệu."""\n    yield 1\n', "values.py"
        )
        self.assertIn("Yields:", findings[0]["missing"])


if __name__ == "__main__":
    unittest.main()
