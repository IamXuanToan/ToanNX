"""Kiểm namespace skill tự tạo, registry và bản sao Codex/Claude."""

import importlib.util
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location(
    "check_workflow_skills",
    Path(__file__).resolve().parents[1] / "check-workflow-skills.py",
)
if SPEC is None or SPEC.loader is None:
    raise RuntimeError("Không nạp được module kiểm skill.")
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class TestWorkflowSkills(unittest.TestCase):
    """Chặn tên nội bộ thiếu namespace và bản skill lệch sau đổi tên."""

    def test_rejects_unprefixed_internal_skill(self) -> None:
        """Thư mục tên cũ hoặc skill tự tạo không có tnx- bị từ chối."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            skill = root / ".agents/skills/fix/SKILL.md"
            skill.parent.mkdir(parents=True)
            skill.write_text("placeholder", encoding="utf-8")
            with patch.object(MODULE, "ROOT", root):
                errors = MODULE.check_skill_namespaces()
            self.assertEqual(len(errors), 1)
            self.assertIn("tnx-", errors[0])

    def test_accepts_registered_internal_and_upstream_names(self) -> None:
        """Skill đăng ký dùng namespace, chuyên môn bên ngoài giữ tên gốc."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("tnx-review-ui-global", "playwright-cli", "sepay", "graphify"):
                skill = root / ".agents/skills" / name / "SKILL.md"
                skill.parent.mkdir(parents=True)
                skill.write_text("placeholder", encoding="utf-8")
            with patch.object(MODULE, "ROOT", root):
                self.assertEqual(MODULE.check_skill_namespaces(), [])

    def test_rejects_unregistered_internal_skill(self) -> None:
        """Có tiền tố nhưng thiếu registry vẫn không thể lọt cổng workflow."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            skill = root / ".agents/skills/tnx-custom/SKILL.md"
            skill.parent.mkdir(parents=True)
            skill.write_text("placeholder", encoding="utf-8")
            with patch.object(MODULE, "ROOT", root):
                errors = MODULE.check_skill_namespaces()
            self.assertEqual(len(errors), 1)
            self.assertIn("registry", errors[0])

    def test_rejects_mismatched_frontmatter_and_mirror(self) -> None:
        """Đổi thư mục mà sót name hoặc bản Claude đều phải được phát hiện."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for base, name in (
                (".agents", "commit-push"),
                (".claude", "tnx-commit-push"),
            ):
                skill = root / base / "skills/tnx-commit-push/SKILL.md"
                skill.parent.mkdir(parents=True)
                skill.write_text(
                    f'---\nname: {name}\ndescription: "Mô tả."\n---\nNội dung.\n',
                    encoding="utf-8",
                )
            with patch.object(MODULE, "ROOT", root):
                errors = MODULE.check_skill("tnx-commit-push")
            self.assertTrue(any("name" in error for error in errors))
            self.assertTrue(any("Claude" in error for error in errors))

    def test_rejects_review_scope_that_disagrees_with_name(self) -> None:
        """Skill global không được mang metadata git-diff dù hai mirror khớp byte."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for base in (".agents", ".claude"):
                directory_path = root / base / "skills/tnx-review-ui-global"
                (directory_path / "references").mkdir(parents=True)
                (directory_path / "references/review-workflow.md").write_text(
                    "Quy trình.", encoding="utf-8"
                )
                (directory_path / "SKILL.md").write_text(
                    '---\nname: tnx-review-ui-global\ndescription: "Rà UI."\nmetadata:\n'
                    "  review-axis: ui\n  review-scope: git-diff\n"
                    "  review-completion: fix-all-and-recheck\n---\n"
                    "Đọc references/review-workflow.md.\n",
                    encoding="utf-8",
                )
            with patch.object(MODULE, "ROOT", root):
                errors = MODULE.check_skill("tnx-review-ui-global")
            self.assertEqual(len(errors), 1)
            self.assertIn("review-scope", errors[0])

    def test_rejects_retired_skill_names(self) -> None:
        """Skill đã bỏ hoặc hậu tố cũ không được tái xuất hiện như entrypoint hợp lệ."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            retired = (
                "tnx-commit-demo",
                "tnx-review-ui-git-diff",
                "tnx-review-plan-global",
                "tnx-review-plan-git-diff",
            )
            for name in retired:
                skill = root / ".agents/skills" / name / "SKILL.md"
                skill.parent.mkdir(parents=True)
                skill.write_text("placeholder", encoding="utf-8")
            with patch.object(MODULE, "ROOT", root):
                errors = MODULE.check_skill_namespaces()
            self.assertEqual(len(errors), len(retired))
            for name in retired:
                self.assertTrue(any(name in error for error in errors))

    def test_plan_requires_full_plan_scope(self) -> None:
        """Review plan dùng scope riêng, không chấp nhận global hoặc Git diff."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for scope in ("plan", "global", "git-diff"):
                with self.subTest(scope=scope):
                    for base in (".agents", ".claude"):
                        path = root / base / "skills/tnx-review-plan"
                        (path / "references").mkdir(parents=True, exist_ok=True)
                        for resource in ("review-workflow.md", "review-plan-matrix.md"):
                            (path / "references" / resource).write_text(
                                "Case kiểm.", encoding="utf-8"
                            )
                        (path / "SKILL.md").write_text(
                            '---\nname: tnx-review-plan\ndescription: "Review plan."\nmetadata:\n'
                            f"  review-axis: plan\n  review-scope: {scope}\n"
                            "  review-completion: fix-all-and-recheck\n---\n"
                            "references/review-workflow.md references/review-plan-matrix.md\n",
                            encoding="utf-8",
                        )
                    with patch.object(MODULE, "ROOT", root):
                        errors = MODULE.check_skill("tnx-review-plan")
                    if scope == "plan":
                        self.assertEqual(errors, [])
                    else:
                        self.assertEqual(len(errors), 1)
                        self.assertIn("review-scope", errors[0])

    def test_rejects_review_without_axis_contract(self) -> None:
        """Review code phải rà tĩnh/sửa nhỏ; trục chuyên trách phải sửa hết và tái kiểm."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name, (axis, scope) in MODULE.REVIEW_CONTRACTS.items():
                expected_completion = (
                    "report-and-small-fixes"
                    if axis == "code"
                    else "fix-all-and-recheck"
                )
                executions = (
                    ("", "static-with-small-fixes", "dynamic")
                    if axis == "code"
                    else ("",)
                )
                cases = (
                    (completion, execution)
                    for completion in (
                        "",
                        "report-only",
                        "fix-all-and-recheck",
                        "report-and-small-fixes",
                    )
                    for execution in executions
                )
                for completion, execution in cases:
                    with self.subTest(
                        name=name, completion=completion, execution=execution
                    ):
                        references = MODULE.REFERENCES[name]
                        for base in (".agents", ".claude"):
                            path = root / base / "skills" / name
                            path.mkdir(parents=True, exist_ok=True)
                            for resource in references:
                                reference_path = path / resource
                                reference_path.parent.mkdir(parents=True, exist_ok=True)
                                reference_path.write_text(
                                    "Case kiểm.", encoding="utf-8"
                                )
                            (path / "SKILL.md").write_text(
                                f'---\nname: {name}\ndescription: "Review."\nmetadata:\n'
                                f"  review-axis: {axis}\n  review-scope: {scope}\n"
                                + (
                                    f"  review-completion: {completion}\n"
                                    if completion
                                    else ""
                                )
                                + (
                                    f"  review-execution: {execution}\n"
                                    if execution
                                    else ""
                                )
                                + "---\n"
                                + " ".join(references)
                                + "\n",
                                encoding="utf-8",
                            )
                        with patch.object(MODULE, "ROOT", root):
                            errors = MODULE.check_skill(name)
                        expected_fields = []
                        if completion != expected_completion:
                            expected_fields.append("review-completion")
                        if axis == "code" and execution != "static-with-small-fixes":
                            expected_fields.append("review-execution")
                        self.assertEqual(len(errors), len(expected_fields))
                        for field in expected_fields:
                            self.assertEqual(sum(field in error for error in errors), 1)


if __name__ == "__main__":
    unittest.main()
