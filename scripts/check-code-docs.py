"""Kiểm cấu trúc docstring/JSDoc bằng AST theo file chỉ định hoặc toàn bộ source được yêu cầu."""

from __future__ import annotations

import argparse
import ast
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def check_python_source(source: str, filename: str) -> list[dict[str, object]]:
    """Đối chiếu docstring của class/hàm có tên với signature và hợp đồng khai báo.

    Args:
        source: Nội dung Python cần phân tích, không thực thi mã nguồn.
        filename: Đường dẫn dùng trong báo cáo phát hiện.

    Returns:
        Các vị trí thiếu mô tả, Args, Returns/Yields hoặc Raises có thể kiểm bằng AST.

    Raises:
        SyntaxError: Source không phải mã Python hợp lệ.
    """
    tree = ast.parse(source, filename=filename)
    findings: list[dict[str, object]] = []
    parents = {child: parent for parent in ast.walk(tree) for child in ast.iter_child_nodes(parent)}

    for node in ast.walk(tree):
        if not isinstance(node, (ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef)):
            continue
        doc = ast.get_docstring(node) or ""
        if node.name == "__init__" and not doc and isinstance(parents.get(node), ast.ClassDef):
            doc = ast.get_docstring(parents[node]) or ""
        missing: list[str] = []
        if not doc or not doc.splitlines()[0].strip():
            missing.append("mô tả trách nhiệm")
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            args = [*node.args.posonlyargs, *node.args.args, *node.args.kwonlyargs]
            args += [arg for arg in (node.args.vararg, node.args.kwarg) if arg is not None]
            for arg in args:
                if arg.arg not in {"self", "cls"} and not re.search(
                    rf"(?m)^\s+\*{{0,2}}{re.escape(arg.arg)}(?:\s*\([^\n]*\))?:\s*\S", doc
                ):
                    missing.append(f"Args: {arg.arg}")
            # Không lấy return/raise của helper lồng làm hợp đồng của hàm bên ngoài.
            pending = list(node.body)
            own_nodes: list[ast.AST] = []
            while pending:
                child = pending.pop()
                if isinstance(child, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef, ast.Lambda)):
                    continue
                own_nodes.append(child)
                pending.extend(ast.iter_child_nodes(child))
            yields = any(isinstance(child, (ast.Yield, ast.YieldFrom)) for child in own_nodes)
            returns = any(
                isinstance(child, ast.Return)
                and child.value is not None
                and not (isinstance(child.value, ast.Constant) and child.value.value is None)
                for child in own_nodes
            )
            annotation = (
                node.returns.value
                if isinstance(node.returns, ast.Constant) and isinstance(node.returns.value, str)
                else ast.unparse(node.returns)
                if node.returns
                else None
            )
            # Annotation chuỗi là cú pháp forward reference hợp lệ, không phải kiểu trả dữ liệu riêng.
            if annotation and annotation not in {"None", "NoReturn", "Never"}:
                returns = True
            section = "Yields" if yields else "Returns" if returns else None
            if section and not re.search(rf"(?m)^\s*{section}:\s*\n\s+\S", doc):
                missing.append(f"{section}:")
            if args and any(arg.arg not in {"self", "cls"} for arg in args) and "Args:" not in doc:
                missing.append("section Args:")
            if any(
                isinstance(child, ast.Raise) and child.exc is not None for child in own_nodes
            ) and not re.search(r"(?m)^\s*Raises:\s*\n\s+\S", doc):
                missing.append("Raises:")
        if missing:
            findings.append({"file": filename, "line": node.lineno, "symbol": node.name, "missing": missing})
    return findings


def main() -> int:
    """Chạy kiểm tra phạm vi tường minh, có thể ghi báo cáo JSON để review theo module.

    Returns:
        Mã thoát 0 khi đạt, 1 khi có thiếu sót, 2 khi không đọc/phân tích được nguồn.

    Raises:
        SystemExit: Tham số CLI thiếu phạm vi hoặc không chọn được source hợp lệ.
    """
    parser = argparse.ArgumentParser(description=__doc__)
    scope = parser.add_mutually_exclusive_group(required=True)
    scope.add_argument("--files", nargs="+", type=Path)
    scope.add_argument("--all", action="store_true", help="Chỉ dùng khi được yêu cầu review toàn hệ thống.")
    parser.add_argument("--report", type=Path, help="Ghi inventory và phát hiện ra JSON.")
    args = parser.parse_args()
    files = args.files or [
        *ROOT.glob("backend/app/**/*.py"),
        *ROOT.glob("frontend/src/**/*.ts"),
        *ROOT.glob("frontend/src/**/*.tsx"),
    ]
    # Test/migration và kiểu sinh có chuẩn riêng; không ép comment lên đầu ra generator.
    selected = sorted(
        {
            path.resolve()
            for path in files
            if path.suffix in {".py", ".ts", ".tsx"}
            and not {"tests", "migrations", "__pycache__"}.intersection(path.parts)
            and not path.name.endswith((".gen.ts", ".d.ts"))
        }
    )
    findings: list[dict[str, object]] = []
    typescript: list[str] = []
    if not selected:
        parser.error("Không có file source Python/TypeScript ứng dụng để kiểm tra.")
    try:
        for path in selected:
            if path.suffix == ".py":
                findings.extend(check_python_source(path.read_text(encoding="utf-8-sig"), str(path)))
            else:
                typescript.append(str(path))
        if typescript:
            node_executable = shutil.which("node")
            if not node_executable:
                raise RuntimeError("Không tìm thấy Node.js để phân tích TypeScript.")
            # Không chạy shell; executable và script cố định, danh sách file chỉ là dữ liệu JSON stdin.
            process = subprocess.run(  # noqa: S603 - chỉ chạy Node đã phân giải, không nội suy lệnh shell.
                [node_executable, str(ROOT / "frontend/scripts/check-code-docs.mjs"), "--stdin"],
                input=json.dumps(typescript),
                capture_output=True,
                text=True,
                encoding="utf-8",
                check=False,
            )
            if process.returncode:
                raise RuntimeError(process.stderr.strip() or "Không chạy được AST TypeScript.")
            findings.extend(json.loads(process.stdout))
    except (OSError, SyntaxError, ValueError, RuntimeError) as error:
        sys.stderr.write(f"Không kiểm tra được source: {error}\n")
        return 2
    report = {
        "files": [str(path) for path in selected],
        "findings": findings,
        "manual_review": (
            "Cần đọc source để kiểm tiếng Việt, ý nghĩa, comment và DRY; không suy ra PASS từ AST."
        ),
    }
    if args.report:
        try:
            args.report.parent.mkdir(parents=True, exist_ok=True)
            args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        except OSError as error:
            sys.stderr.write(f"Không ghi được báo cáo: {error}\n")
            return 2
    else:
        for item in findings:
            sys.stdout.write(
                f"{item['file']}:{item['line']} {item['symbol']}: thiếu {', '.join(item['missing'])}\n"
            )
    sys.stdout.write(f"Đã kiểm {len(selected)} file; {len(findings)} khai báo thiếu tài liệu cấu trúc.\n")
    return int(bool(findings))


if __name__ == "__main__":
    # Console Windows có thể dùng cp1252; báo cáo tiếng Việt phải giữ UTF-8 khi gọi trực tiếp.
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    raise SystemExit(main())
