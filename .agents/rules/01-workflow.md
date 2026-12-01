---
trigger: always_on
description: Quy trình làm một việc trong repo và bảng "đổi gì thì cập nhật gì" để không sót.
---

# Quy trình làm việc

Skill do repo tự tạo dùng tiền tố `tnx-` ở cả tên thư mục, frontmatter và lệnh gọi. Skill chuyên môn bên ngoài giữ tên gốc; quy tắc tạo/đổi skill ở `docs/rules/common.md` §4.

Có thể gọi trực tiếp `/tnx-start-task`, `/tnx-fix`, `/tnx-review-code-git-diff` trong Claude Code hoặc `$tnx-start-task`, `$tnx-fix`, `$tnx-review-code-git-diff`
trong Codex mà không dán `prompt.md`; skill lấy ngữ cảnh task hiện hành và tự đọc rule, docs, source. Chat thường vẫn
chọn workflow theo bảng bên dưới. Nếu gọi `tnx-start-task`/`tnx-fix` trong phiên mới mà không có mục tiêu/triệu chứng, hỏi
thông tin tối thiểu cần thiết và tiếp tục khảo sát phần độc lập.

## Các bước

1. Mỗi yêu cầu chat, đọc các rule `always_on` trong `.agents/rules/`; chọn rule `model_decision` theo ngữ nghĩa
   yêu cầu và nạp rule `glob` khi mở/sửa file khớp. Đọc `docs/rules/` đầy đủ theo phần việc. Người dùng không cần
   dán `prompt.md`, gõ tên skill hoặc lệnh slash. Việc UI thì dùng skill `ui-ux` trước khi thiết kế.
2. Phân tích: `graphify query`, tra `docs/common-catalog.md`, ghi ra common sẽ dùng lại.
3. Triển khai đúng lớp và convention hiện có, không tạo pattern mới khi đã có quy chuẩn.
4. Tự kiểm từng file đã mở theo `.agents/rules/90-done-checklist.md`, sửa vi phạm thấy được.
5. Chạy kiểm tra **chỉ cho phần đã sửa** (bên dưới).
- Review lấy phạm vi từ tên global/git-diff; tracker NEEDS_CHECK/PASS chỉ là lịch sử. Không có diff thì bản git-diff lưu báo cáo sạch và dừng.
7. Báo cáo: đã đổi gì (BE/FE/tài liệu), common dùng lại/thêm, vi phạm đã sửa, lệnh kiểm tra + kết quả, phần chưa
   kiểm và lý do, việc còn tồn. **Không tự thao tác Git và không tự gợi ý nội dung commit** khi chưa được yêu cầu;
   chỉ soạn khối `text` commit khi người dùng yêu cầu (`tnx-commit-demo`) hoặc thực hiện commit và push khi người dùng gọi
   (`tnx-commit-push`), và tuyệt đối không thêm `Co-Authored-By:` hay nguồn AI bên ngoài.

## Chọn skill đúng việc

| Việc | Skill |
| --- | --- |
| Review UI từng màn/tab | `tnx-review-ui-global` / `tnx-review-ui-git-diff`; phạm vi theo tên, báo cáo và tái kiểm tại `docs/audit/README.md` |
| Lên kế hoạch, viết đặc tả kỹ thuật và lưu vào `docs/plans/<YYYY>/<MM>/<DD>/` | `tnx-create-plan`; đọc rule, `docs/` và source trước khi thiết kế |
| Review Plan | `tnx-review-plan-global` / `tnx-review-plan-git-diff`; phạm vi theo tên, báo cáo và tái kiểm tại `docs/audit/README.md` |
| Bắt đầu và triển khai task/tính năng mới | `tnx-start-task`; đọc source, rule và `docs/` liên quan trước khi viết |
| Sửa bug, regression, test fail hoặc hành vi sai | `tnx-fix`; tái hiện, tìm nguyên nhân gốc, sửa và kiểm hồi quy |
| Review Code | `tnx-review-code-global` / `tnx-review-code-git-diff`; phạm vi theo tên, báo cáo và tái kiểm tại `docs/audit/README.md` |
| Tự tạo test FE/BE, chạy Playwright chụp ảnh sửa lỗi UI và monkey test | `tnx-test`; soi ảnh chụp, bóc bug bằng thao tác hỗn loạn, sửa và khóa regression test |
| Tái cấu trúc code BE/FE sạch mà giữ nguyên contract | `tnx-refactor`; tách lớp, một đơn vị/file, tái sử dụng `docs/common-catalog.md` |
| Review Bảo mật | `tnx-review-security-global` / `tnx-review-security-git-diff`; phạm vi theo tên, báo cáo và tái kiểm tại `docs/audit/README.md` |
| Review i18n | `tnx-i18n-audit-global` / `tnx-i18n-audit-git-diff`; phạm vi theo tên, báo cáo và tái kiểm tại `docs/audit/README.md` |
| Review Phân quyền | `tnx-permission-audit-global` / `tnx-permission-audit-git-diff`; phạm vi theo tên, báo cáo và tái kiểm tại `docs/audit/README.md` |
| Thiết kế model và Django migration an toàn cho PostgreSQL/Neon | `tnx-db-migration`; kiểm `UniqueConstraint` xóa mềm, index, `sqlmigrate` và migrate local |
| Soạn gợi ý nội dung commit chuẩn để dán vào VS Code | `tnx-commit-demo`; chỉ chạy khi được yêu cầu, không stage/commit/push và không thêm `Co-Authored-By:` |
| Kiểm tra, tái lập đủ cổng GitHub CI (BE/FE/api-types/rule-skill), stage, commit chuẩn và push lên remote | `tnx-commit-push`; chỉ chạy khi người dùng gọi rõ ràng (hoặc yêu cầu đảm bảo CI pass rồi push), tôn trọng git hook, không thêm `Co-Authored-By:` |
| Hỏi về cấu trúc, quan hệ file/symbol hoặc nội dung codebase | `graphify`; query graph hiện có trước khi đọc rộng, chỉ update theo điều kiện của `AGENTS.md` |
| Tích hợp/tra dữ liệu SePay, chuyển khoản, VietQR, webhook thanh toán, hóa đơn | `sepay`; đọc trước khi gọi công cụ SePay |
| Người dùng yêu cầu audit bảo mật / code an toàn | `security-best-practices`; xem rule `security-review` |
| Người dùng yêu cầu rà hiệu năng Django | `django-perf-review`; xem rule `performance-review` |
| Viết/review React, Next.js | `vercel-react-best-practices`; giữ quy tắc Client-only của repo |
| Người dùng yêu cầu đo tốc độ trang/Core Web Vitals | `web-perf`; đo trên URL/môi trường thực, ghi rõ giới hạn công cụ |
| Viết/sửa unit test FE | `vitest` |
| Viết/sửa Playwright spec | `playwright-best-practices` |
| Mở UI thật, chụp và kiểm tương tác | `playwright-cli` |
| Thiết kế UI / rà UX | `ui-ux` / `web-design-guidelines` theo giai đoạn |

`tnx-start-task`, `tnx-fix`, `tnx-review-code-git-diff`, `tnx-review-ui-git-diff` là workflow; skill chuyên môn chỉ nạp thêm khi phần việc cần. Chỉ chọn một
workflow chính theo mục đích câu chat; `tnx-review-code-git-diff` chạy khi người dùng yêu cầu rà cuối, không mặc định sau mỗi
task. Nếu skill phù hợp chưa có trong project, cài vào `.agents/skills/` và `.claude/skills/` trước khi dùng,
kiểm tên, frontmatter và trigger; không tự thêm dependency của ứng dụng. `docs/rules/` quyết định kiến trúc,
phạm vi test và quyền thao tác.

## Kiểm tra theo phần đã sửa

| Đã sửa | Chạy |
| --- | --- |
| File Python | `uv run ruff format <file>`, `uv run ruff check <file>`, `uv run mypy <file>` |
| Endpoint/service | `uv run pytest --reuse-db app/<m>/tests/test_<x>.py` (DB local) |
| Route, view, quyền, serializer | thêm `core/tests/test_endpoint_access.py`, `test_module_conventions.py`, `test_openapi_schema.py` |
| Bất kỳ thứ gì vào OpenAPI (kể cả docstring view/method) | `pnpm api:types` trong `frontend/`, commit `api-schema.gen.ts` |
| File TS/TSX | `pnpm exec eslint <file>`, `pnpm exec prettier --check <file>`, `pnpm typecheck` |
| Logic FE có test | `pnpm test tests/unit/<file>.test.ts` |
| Route/page/layout/config FE | `pnpm build` (build vào thư mục riêng phải trả lại `tsconfig.json` nếu bị ghi đè) |
| Luồng người dùng | `pnpm e2e tests/e2e/<luồng>.spec.ts` |

Việc đổi UI/luồng: viết hoặc cập nhật test liên quan để bao phủ các trạng thái và tương tác bị ảnh hưởng; dùng
`playwright-cli` mở UI thật, chụp ảnh, kiểm responsive, console và network, rồi phân tích ảnh để sửa lỗi nhìn thấy.
Không chạy toàn bộ E2E khi chưa được yêu cầu; nếu môi trường không mở được UI, ghi rõ phần chưa xác minh.

## Đổi gì thì cập nhật gì (cùng lần sửa)

| Thay đổi | Phải cập nhật |
| --- | --- |
| Model, quyền, route, sự kiện, webhook/callback của module | `docs/modules/<m>/README.md` |
| Cách một chức năng chạy | `docs/features/<chức-năng>.md` (+ mục lục `docs/README.md` nếu file mới) |
| Thêm/đổi/xóa common BE/FE | `docs/common-catalog.md` |
| Thêm/đổi/xóa biến môi trường | `.env.example` (chú thích tiếng Việt), `docs/guides/deployment.md` nếu production |
| OpenAPI (route, serializer, view, docstring, mã lỗi) | `frontend/src/shares/types/api-schema.gen.ts` qua `pnpm api:types` |
| Rule trong `docs/rules/` | Rule AI tương ứng trong `.agents/rules/` → `python scripts/sync-ai-rules.py` |
| `CLAUDE.md` | `AGENTS.md` (và ngược lại), nội dung rule khớp nhau |
| Quy trình/bảng kiểm | `prompt.md` |
| Thay đổi lớn (thêm/gộp module, dời ≥ 10 file, đổi cấu trúc thư mục) | `graphify update .` |

- **Review shortcode theo phạm vi**: global kiểm toàn bộ, git-diff kiểm mục bị đổi và caller/common bị tác động; không lấy tracker PASS để bỏ qua phần trong inventory, không tự lan sang phần độc lập.

## Chuẩn phạm vi review và kho audit

Mọi review nội bộ tách tên `*-global` và `*-git-diff` (code, UI, security, i18n, permission, plan). Global kiểm toàn bộ inventory của trục, kể cả PASS/ngoài diff; git-diff lấy staged/unstaged/untracked/rename/delete và caller/common/API ảnh hưởng. Git-diff sạch phải lưu Không có thay đổi và dừng, không tự chuyển global. Chat không nêu mode dùng git-diff; yêu cầu toàn hệ thống dùng global; giới hạn người dùng luôn được ghi rõ.

Mọi kết quả review, kể cả lượt sạch hoặc bị chặn, lưu trong `docs/audit/<trục>/<mode>/` theo mẫu `docs/audit/review-template.md`. Trước khi kiểm phải đọc báo cáo/finding cũ liên quan, chuẩn bị môi trường/quyền/dữ liệu/công cụ và inventory; cập nhật tiến độ, tái kiểm bằng chứng mới, ghi phần chưa kiểm và link vào `docs/audit/README.md`. Tracker ở `docs/audit/code-audit-tracker.md` chỉ là lịch sử, không thay thế phạm vi hoặc bằng chứng. UI/plan không tự mark-checked trục khác. Không tự chạy full suite/E2E hoặc Git vì có chữ global. Chi tiết và bảng lệnh tại `docs/audit/README.md`.
