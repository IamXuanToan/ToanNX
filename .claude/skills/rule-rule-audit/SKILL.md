---
name: rule-rule-audit
description: "Dùng khi người dùng yêu cầu rà soát rule hoặc kiểm tra tuân thủ toàn hệ thống, ghi báo cáo vi phạm và đề xuất bổ sung rule; không dùng cho task thường."
---

<!-- Sinh tự động từ .agents/rules/91-rule-audit.md bằng scripts/sync-ai-rules.py. Không sửa tay. -->

# Rà soát rule toàn hệ thống

Chỉ chạy khi được yêu cầu. Không sửa code trong bước rà soát; sửa là việc riêng sau khi người dùng duyệt.

Rule này dành cho yêu cầu **chỉ kiểm toán rule/báo cáo tuân thủ**. Review code mặc định là rà tĩnh và báo finding qua `tnx-review-code`/`tnx-review-code-global`; tự sửa lỗi đơn giản, lỗi phức tạp chỉ sửa khi người dùng giao rõ. Yêu cầu sửa/cập nhật rule hoặc skill đã là quyền sửa trong phạm vi đó, không hỏi lại chỉ vì có chữ “rule”. Không tự bắt đầu quét toàn repo khi người dùng chỉ chuẩn bị skill cho đợt review sau.

Khi kiểm tài liệu code, dùng cổng docstring/comment/DRY của `tnx-review-code-global/references/documentation-dry-checklist.md`: gồm helper private, signature và ý nghĩa comment; không chỉ đếm docstring hoặc dựa vào lint. Bảng báo cáo nêu file:symbol, thiếu/sai gì, Đạt/Đã sửa/Chưa kiểm. Chế độ toàn hệ thống không bỏ qua file đã PASS.

## Các bước

1. Đọc `docs/rules/*`, `CLAUDE.md`, `.agents/rules/*`, `docs/common-catalog.md`.
2. Chạy kiểm tra tự động **chỉ đọc**, không sửa:
   - Backend: `uv run ruff check .`, `uv run mypy .`,
     `uv run pytest --reuse-db app/core/tests/test_one_class_per_file.py app/core/tests/test_module_conventions.py
     app/core/tests/test_endpoint_access.py app/core/tests/test_openapi_schema.py` (DB local).
   - Frontend: `pnpm lint`, `pnpm typecheck`, `pnpm test tests/unit/one-unit-per-file.test.ts
     tests/unit/module-structure.test.ts tests/unit/table-conventions.test.ts tests/unit/module-registry.test.ts
     tests/unit/theme-tokens.test.ts tests/unit/api-contract.test.ts`.
   - Đồng bộ: `python scripts/sync-ai-rules.py --check`; `git diff --exit-code` sau `pnpm api:types`.
3. Rà tay theo bảng kiểm `.agents/rules/90-done-checklist.md` các vùng hay sai: điểm vào gọi ORM, service tạo trong method, View có logic,
   bảng ẩn nút thay vì khóa, màu thiếu token, chuỗi không qua i18n, env thiếu trong `.env.example`, tài liệu lệch code.
4. Ghi báo cáo `docs/audit/<yyyy-mm-dd>-rule-audit.md`:

| Mức | File:dòng | Vi phạm | Rule | Cách sửa | Ảnh hưởng (số file, có đổi API/migration?) |
| --- | --- | --- | --- | --- | --- |

5. Mục cuối báo cáo: rule còn thiếu hoặc mơ hồ, đề xuất thêm vào `docs/rules/` + `.agents/rules/` + `prompt.md`.
