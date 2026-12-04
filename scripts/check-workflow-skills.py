"""Kiểm skill workflow có thể được chọn và giống nhau ở Codex/Claude."""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PROJECT_SKILL_PREFIX = "tnx-"
REVIEW_BASES = {
    "tnx-review-code": "code",
    "tnx-review-ui": "ui",
    "tnx-review-security": "security",
    "tnx-i18n-audit": "i18n",
    "tnx-permission-audit": "permission",
}
REVIEW_SCOPES = ("global", "git-diff")
REVIEW_CONTRACTS = {
    (f"{base}-global" if scope == "global" else base): (axis, scope)
    for base, axis in REVIEW_BASES.items()
    for scope in REVIEW_SCOPES
}
REVIEW_CONTRACTS["tnx-review-plan"] = ("plan", "plan")
NAMES = ("tnx-start-task", "tnx-fix", *REVIEW_CONTRACTS)
PROJECT_SKILLS = (
    "tnx-create-plan",
    "tnx-test",
    "tnx-refactor",
    "tnx-db-migration",
    "tnx-commit-push",
)
REFERENCES: dict[str, tuple[str, ...]] = {
    "tnx-create-plan": (
        "references/plan-template.md",
        "references/planning-checklist.md",
    ),
    "tnx-start-task": ("references/acceptance-matrix.md",),
    "tnx-fix": ("references/regression-matrix.md",),
    "tnx-test": ("references/test-patterns.md", "references/monkey-testing.md"),
    "tnx-refactor": ("references/refactor-checklist.md",),
    "tnx-commit-push": ("references/ci-matrix.md",),
}
for _review_base in REVIEW_BASES:
    REFERENCES[f"{_review_base}-global"] = ("references/review-workflow.md",)
    REFERENCES[_review_base] = (f"../{_review_base}-global/references/review-workflow.md",)
REFERENCES["tnx-review-plan"] = (
    "references/review-workflow.md",
    "references/review-plan-matrix.md",
)
SPECIALISTS = (
    "ui-ux",
    "web-design-guidelines",
    "vercel-react-best-practices",
    "security-best-practices",
    "django-perf-review",
    "vitest",
    "playwright-best-practices",
    "playwright-cli",
    "web-perf",
    "sepay",
)
FRONTMATTER = re.compile(r"\A---\n(?P<header>.*?)\n---\n(?P<body>.*)\Z", re.DOTALL)


def check_skill_namespaces() -> list[str]:
    """Kiểm skill tự tạo có namespace và registry, skill bên ngoài giữ tên gốc.

    Returns:
        Các thư mục skill nội bộ chưa đặt tiền tố hoặc chưa đăng ký workflow.
    """
    errors: list[str] = []
    registered = {*NAMES, *PROJECT_SKILLS}
    upstream = {*SPECIALISTS, "graphify"}
    for source in sorted((ROOT / ".agents" / "skills").glob("*/SKILL.md")):
        name = source.parent.name
        if name in upstream:
            continue
        if not name.startswith(PROJECT_SKILL_PREFIX):
            errors.append(f"{name}: skill nội bộ phải dùng tiền tố {PROJECT_SKILL_PREFIX}")
        elif name not in registered:
            errors.append(f"{name}: skill nội bộ chưa có trong registry workflow")
    return errors


def _check_skill_tree(name: str, source_dir: Path, mirror_dir: Path) -> list[str]:
    """Kiểm mọi file con của skill khớp byte giữa .agents và .claude.

    Args:
        name: Tên skill dùng trong thông báo sai lệch.
        source_dir: Thư mục nguồn skill trong .agents.
        mirror_dir: Thư mục bản tương ứng trong .claude.

    Returns:
        Danh sách lỗi thiếu file hoặc lệch nội dung sau chuẩn hóa xuống dòng.
    """
    errors: list[str] = []
    source_files = sorted(
        p.relative_to(source_dir).as_posix()
        for p in source_dir.rglob("*")
        if p.is_file() and p.name != "SKILL.md" and "__pycache__" not in p.parts
    )
    mirror_files = sorted(
        p.relative_to(mirror_dir).as_posix()
        for p in mirror_dir.rglob("*")
        if p.is_file() and p.name != "SKILL.md" and "__pycache__" not in p.parts
    )
    if source_files != mirror_files:
        errors.append(
            f"{name}: danh sách file phụ (.agents vs .claude) không khớp: {source_files} != {mirror_files}"
        )
        return errors
    for rel in source_files:
        src_bytes = (source_dir / rel).read_bytes().replace(b"\r\n", b"\n")
        dst_bytes = (mirror_dir / rel).read_bytes().replace(b"\r\n", b"\n")
        if src_bytes != dst_bytes:
            errors.append(f"{name}: bản Claude của {rel} khác nguồn .agents")
    return errors


def check_skill(name: str) -> list[str]:
    """Trả các lỗi cấu trúc của một skill, không thay đổi file.

    Args:
        name: Tên thư mục skill cần kiểm metadata, trigger và tài liệu liên kết.

    Returns:
        Danh sách lỗi cấu trúc hoặc sai lệch giữa hai bản Codex/Claude.
    """
    errors: list[str] = []
    source = ROOT / ".agents" / "skills" / name / "SKILL.md"
    mirror = ROOT / ".claude" / "skills" / name / "SKILL.md"
    if not source.is_file() or not mirror.is_file():
        return [f"{name}: thiếu SKILL.md ở .agents hoặc .claude"]
    content = source.read_text(encoding="utf-8").replace("\r\n", "\n")
    if content != mirror.read_text(encoding="utf-8").replace("\r\n", "\n"):
        errors.append(f"{name}: bản Claude khác nguồn .agents")
    match = FRONTMATTER.match(content)
    if not match:
        return [*errors, f"{name}: thiếu frontmatter YAML"]
    header = match.group("header")
    if name in REVIEW_CONTRACTS:
        axis, scope = REVIEW_CONTRACTS[name]
        if not re.search(rf"(?m)^  review-scope: {re.escape(scope)}$", header):
            errors.append(f"{name}: review-scope không khớp biến thể")
        if not re.search(rf"(?m)^  review-axis: {re.escape(axis)}$", header):
            errors.append(f"{name}: review-axis không khớp registry")
        completion = "report-and-small-fixes" if axis == "code" else "fix-all-and-recheck"
        if not re.search(rf"(?m)^  review-completion: {re.escape(completion)}$", header):
            errors.append(f"{name}: review-completion phải là {completion} theo nhiệm vụ của trục {axis}")
        if axis == "code" and not re.search(r"(?m)^  review-execution: static-with-small-fixes$", header):
            errors.append(f"{name}: review code phải khai review-execution: static-with-small-fixes")
    metadata = dict(re.findall(r"(?m)^(name|description):\s*(.+)$", header))
    if metadata.get("name") != name:
        errors.append(f"{name}: trường name không khớp tên thư mục")
    raw_description = metadata.get("description", "").strip()
    if not (raw_description.startswith('"') and raw_description.endswith('"')):
        errors.append(f"{name}: description phải được bọc dấu nháy YAML")
    description = raw_description.strip('"')
    if not description or len(description) > 1024:
        errors.append(f"{name}: description trống hoặc dài hơn 1024 ký tự")
    if not match.group("body").strip():
        errors.append(f"{name}: thiếu hướng dẫn trong thân skill")
    if re.search(r"(?m)^user-invocable:\s*false\s*$", header):
        errors.append(f"{name}: đang tắt gọi trực tiếp bằng /{name}")
    if re.search(r"(?m)^disable-model-invocation:\s*true\s*$", header):
        errors.append(f"{name}: đang tắt kích hoạt tự động trong Claude")
    if re.search(r"(?m)^context:\s*fork\s*$", header):
        errors.append(f"{name}: chạy tách hội thoại nên không lấy được task hiện hành")
    policy = source.parent / "agents" / "openai.yaml"
    if policy.is_file() and "allow_implicit_invocation: false" in policy.read_text(encoding="utf-8"):
        errors.append(f"{name}: đang tắt kích hoạt tự động")
    for relative in REFERENCES.get(name, ()):
        resource = source.parent / relative
        claude_resource = mirror.parent / relative
        if relative not in match.group("body"):
            errors.append(f"{name}: chưa dẫn tới {relative}")
        if not resource.is_file() or not claude_resource.is_file():
            errors.append(f"{name}: thiếu {relative} ở .agents hoặc .claude")
        elif resource.read_bytes().replace(b"\r\n", b"\n") != claude_resource.read_bytes().replace(
            b"\r\n", b"\n"
        ):
            errors.append(f"{name}: bản Claude của {relative} khác nguồn .agents")
    return errors


def main() -> int:
    """Kiểm các skill project và bảng định tuyến trong rule AI.

    Returns:
        Mã thoát 0 khi các skill khớp, 1 khi có lỗi đã ghi ra stderr.
    """
    for stream in (sys.stdout, sys.stderr):
        configure = getattr(stream, "reconfigure", None)
        if configure is not None:
            configure(encoding="utf-8")
    errors = check_skill_namespaces()
    errors.extend(error for name in (*NAMES, *PROJECT_SKILLS) for error in check_skill(name))
    router = (ROOT / ".agents" / "rules" / "01-workflow.md").read_text(encoding="utf-8")
    for name in (*NAMES, *PROJECT_SKILLS):
        if not re.search(rf"(?m)^\|[^\n]*`{re.escape(name)}`[^\n]*\|$", router):
            errors.append(f"{name}: thiếu trong bảng chọn workflow")
    for name in (*NAMES, *PROJECT_SKILLS):
        source_dir = ROOT / ".agents" / "skills" / name
        mirror_dir = ROOT / ".claude" / "skills" / name
        if source_dir.is_dir() and mirror_dir.is_dir():
            errors.extend(_check_skill_tree(name, source_dir, mirror_dir))
    for name in SPECIALISTS:
        source = ROOT / ".agents" / "skills" / name / "SKILL.md"
        mirror = ROOT / ".claude" / "skills" / name / "SKILL.md"
        if not source.is_file() or not mirror.is_file():
            errors.append(f"{name}: skill chuyên môn chưa cài ở cả .agents và .claude")
            continue
        content = source.read_text(encoding="utf-8").replace("\r\n", "\n")
        specialist_match = FRONTMATTER.match(content)
        if not specialist_match:
            errors.append(f"{name}: thiếu frontmatter để trigger")
        elif not re.search(rf'(?m)^name:\s*"?{re.escape(name)}"?\s*$', specialist_match.group("header")):
            errors.append(f"{name}: name trong frontmatter không khớp thư mục")
        elif not re.search(r"(?m)^description:\s*\S", specialist_match.group("header")):
            errors.append(f"{name}: thiếu description để chọn theo ngữ nghĩa")
        if content != mirror.read_text(encoding="utf-8").replace("\r\n", "\n"):
            errors.append(f"{name}: bản Claude khác nguồn .agents")
    # Giữ quy tắc shortcode được nối với lượt rà tĩnh, không ép thành kiểm thử UI.
    shortcode_requirements = {
        "docs/rules/frontend.md": (
            "## Rà soát shortcode và danh mục khi reviewcode",
            "Inventory",
            "DB là nguồn dữ liệu",
            "Shortcut chỉ cho danh mục đơn giản 2–3 trường cơ bản",
            "Ngoại lệ đã chốt: `PagePath` và `ClassificationRule`",
        ),
        ".agents/skills/tnx-review-code-global/references/review-workflow.md": (
            "## 3. Giữ giới hạn công việc",
            "docs/rules/frontend.md",
        ),
        ".agents/skills/tnx-review-code-global/references/review-matrix.md": (
            "## Shortcode — rà tĩnh theo phạm vi",
        ),
        ".agents/rules/90-done-checklist.md": ("Khi reviewcode:",),
    }
    for relative, required in shortcode_requirements.items():
        content = (ROOT / relative).read_text(encoding="utf-8")
        for fragment in required:
            if fragment not in content:
                errors.append(f"{relative}: thiếu cổng review shortcode: {fragment}")
    for error in errors:
        sys.stderr.write(f"Lỗi: {error}\n")
    if errors:
        return 1
    total = len(NAMES) + len(PROJECT_SKILLS)
    sys.stdout.write(
        f"Skill project khớp ở Codex/Claude ({total} skill: "
        f"{len(NAMES)} workflow, {len(PROJECT_SKILLS)} hỗ trợ).\n"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
