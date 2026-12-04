"""Kiểm đường dẫn kho audit và loại file đã xóa khỏi inventory tracker."""

import importlib.util
import re
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location(
    "audit_tracker_tested", Path(__file__).resolve().parents[1] / "audit_tracker.py"
)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError("Không nạp được công cụ tracker.")
MODULE = importlib.util.module_from_spec(SPEC)
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)


class TestAuditTracker(unittest.TestCase):
    """Khóa hồi quy việc chuyển docs/reports sang docs/audit."""

    def test_generated_log_uses_current_review_commands(self) -> None:
        """Lệnh trong nhật ký mẫu phải dùng các tên review không hậu tố đã đăng ký."""
        content = MODULE.default_log_block("2026-12-01")
        commands = re.findall(r"`/(tnx-[a-z0-9-]+)`", content)
        self.assertEqual(
            commands, ["tnx-review-code", "tnx-review-security", "tnx-i18n-audit", "tnx-permission-audit"]
        )

    def test_default_tracker_uses_audit_directory(self) -> None:
        """Đường dẫn mặc định và danh sách loại trừ cùng trỏ kho audit mới."""
        self.assertEqual(
            MODULE.TRACKER_PATH.relative_to(MODULE.ROOT).as_posix(), "docs/audit/code-audit-tracker.md"
        )
        self.assertIn("docs/audit/code-audit-tracker.md", MODULE.EXCLUDED_EXACT)

    def test_inventory_drops_deleted_files_and_keeps_untracked_files(self) -> None:
        """Đổi tên/xóa chưa commit không để lại hàng mồ côi trong tracker."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "alive.py").write_text("", encoding="utf-8")
            (root / "new.py").write_text("", encoding="utf-8")
            with (
                patch.object(MODULE, "ROOT", root),
                patch.object(MODULE, "_run_git", side_effect=["deleted.py\0alive.py\0", "new.py\0"]),
            ):
                self.assertEqual(MODULE.collect_repo_files(), ["alive.py", "new.py"])
