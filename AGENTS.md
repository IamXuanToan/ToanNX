# AGENTS.md — ToanNX

**Review code là rà tĩnh và sửa lỗi đơn giản**: `tnx-review-code` và `tnx-review-code-global` đối chiếu rule, tìm bug/lỗ hổng và tự sửa lỗi đơn giản đã rõ từ source: bản sửa cục bộ, ít rủi ro, giữ contract và kiến trúc. Lỗi phức tạp, liên quan quyết định nghiệp vụ, quyền/bảo mật nhạy cảm, migration hoặc phải kiểm chứng rộng thì báo finding/hướng sửa, không tự mở rộng xử lý. Sau sửa chạy kiểm tra tối thiểu đúng phần thay đổi; không mặc định dựng DB/server/tài khoản QA, tạo test hàng loạt, mở browser hay kiểm ma trận UI/quyền/locale/theme. Global quét inventory rồi đọc sâu phần rủi ro; phân biệt đã quét và đã đọc. Hoàn tất sau lượt rà, sửa lỗi đơn giản và báo lỗi phức tạp còn lại; không lặp kiểm–sửa vô hạn. Công việc sửa lớn hoặc kiểm thử chuyên sâu chỉ thực hiện khi được giao rõ.

**Kiểm UI từng màn/tab (`tnx-review-ui`)**: ưu tiên phạm vi người dùng; mặc định theo code Git diff gồm staged/unstaged/untracked và caller/common/API liên quan; không có code thay đổi thì bản git-diff ghi Không có thay đổi và dừng; muốn toàn hệ thống dùng biến thể global Admin/Portal/Public. Lập inventory, mở từng màn và bấm từng tab/tab lồng, kiểm dialog/form/bảng, desktop/mobile, theme/locale/quyền, xem ảnh và console/network; báo Đạt/Đã sửa/Chưa kiểm kèm bằng chứng. Không suy ra đạt từ đọc source hoặc vài màn mẫu, không tự chạy full suite/E2E/Git. Tạo/cập nhật skill không phải lệnh chạy audit UI. Chi tiết: `docs/rules/frontend.md` mục Rà UI theo màn hình và tab.

Đọc theo thứ tự trước khi viết code:

1. [SYSTEM_CONTEXT.md](SYSTEM_CONTEXT.md) — bối cảnh và quyết định đã chốt.
2. [docs/rules/common.md](docs/rules/common.md) — rule chung (code sạch, bảo mật, API contract, test).
3. [docs/rules/backend.md](docs/rules/backend.md) — Django: `url → view → service → repository`, base trong `app/core`.
4. [docs/rules/frontend.md](docs/rules/frontend.md) — Next.js: `page → view → component+hook → hook → service`.
5. [docs/rules/git.md](docs/rules/git.md) — tên nhánh, commit và quy trình push.
6. [docs/common-catalog.md](docs/common-catalog.md) — danh mục common BE + FE đang có (tra trước khi viết).

Mục lục tài liệu: [docs/README.md](docs/README.md) — `docs/architecture/` (kiến trúc, xác thực, phân quyền, i18n,
kiểm thử), `docs/guides/` (triển khai, R2, OAuth, thông báo, tài chính), `docs/modules/<module>/` (tài liệu từng
module), `docs/features/` (mô tả từng chức năng: phạm vi quyền, ẩn/khóa theo quyền, cột Thao tác, sidebar, file
công khai/riêng tư, Web Push). Lý do của các chuẩn: [docs/plans/2026/11/15/system-standardization-plan.md](docs/plans/2026/11/15/system-standardization-plan.md).

Ba skill workflow đã chứa quy trình giao việc: Claude Code gọi `/tnx-start-task`, `/tnx-fix`, `/tnx-review-code`; Codex gọi
`$tnx-start-task`, `$tnx-fix`, `$tnx-review-code`, hoặc chỉ chat thường để AI tự chọn. [prompt.md](prompt.md) là bản tra cứu tùy chọn,
không cần dán khi gọi skill. Rule cho AI (tóm tắt, có trigger): [.agents/rules/](.agents/rules/);
sinh bản cho Claude Code: `python scripts/sync-ai-rules.py` (kiểm lệch: `--check`).

**Mỗi lượt chat trong repo**: tự đọc `.agents/rules/00-core.md`, `01-workflow.md`, `90-done-checklist.md`;
chọn các rule `model_decision` theo nghĩa yêu cầu và đọc chúng; khi mở hoặc sửa file thì đọc rule `glob` có mẫu
khớp đường dẫn. Chọn skill project theo mô tả trong `.agents/skills/*/SKILL.md` và bảng ở `01-workflow.md`;
đọc skill đã chọn trước khi làm. Nếu một skill cần dùng chưa có trong project, cài vào cả `.agents/skills/` và
`.claude/skills/`, rồi kiểm trigger trước khi dùng. Người dùng chỉ cần giao việc bằng chat thường.

## Quy tắc cốt lõi

- **Không bao giờ dùng giờ của trình duyệt**: thời điểm hiện tại lấy từ giờ server; lịch/ngày/giờ nghiệp vụ luôn theo `DEFAULT_TIMEZONE = Asia/Ho_Chi_Minh` (UTC+7), không theo timezone hay đồng hồ thiết bị. Client dùng `getSyncedNow` / `useSystemNow`; giá trị mặc định và ô lịch dùng `getSystemCalendarDate`, datetime gửi API dùng `parseSystemDateTime`. Không dùng `Date.now()`, `new Date()` không đối số hoặc timezone ngầm ở code client. DatePicker được dùng Date làm tọa độ lịch đã quy đổi, không coi Date đó là instant để gửi API. Test phải giữ cùng kết quả khi đổi timezone và làm lệch đồng hồ thiết bị; không sửa kỳ vọng theo giờ máy để làm CI xanh.

- **Tạo/đổi skill nội bộ**: dùng tiền tố `tnx-` (ToanNX), tên thư mục và frontmatter `name` khớp ở `.agents/skills/` và `.claude/skills/`; cập nhật lệnh gọi, link, bảng workflow và registry `scripts/check-workflow-skills.py`, chạy kiểm parity. Skill bên ngoài giữ tên gốc; `rule-*` là bản sinh. Không giữ bản skill trùng dưới tên cũ.

- **Docstring/comment/DRY bắt buộc**: Python Google-style và JSDoc tiếng Việt phải khớp signature, cả helper private/named handler; đủ tham số, kết quả và lỗi/side effect có ý nghĩa. Comment giải thích logic khó; route/segment/key/config cùng vai trò khai gốc một lần. Chạy `python scripts/check-code-docs.py --files <source...>` rồi đọc source để kiểm chất lượng. Khi người dùng yêu cầu review toàn hệ thống, `tnx-review-code` lập inventory toàn source, kể cả PASS/ngoài diff, ghi đã kiểm/chưa kiểm; không tự chạy full test suite. Chuẩn đầy đủ: `docs/rules/common.md` §4, `backend.md` mục Docstring Python, `frontend.md` §2.

- **Đồng bộ `AGENTS.md` ↔ `CLAUDE.md`**: sửa file này thì sửa luôn phần tương ứng trong `CLAUDE.md` (và ngược
  lại) trong cùng lần đó; nội dung rule hai file phải khớp. Đổi rule trong `docs/rules/` có tóm tắt ở đây thì
  cập nhật cả hai.
- **Rule AI: nguồn duy nhất là `.agents/rules/`, bản rule Claude được sinh tự động**: mỗi `.agents/rules/<số>-<tên>.md` có
  frontmatter `trigger` (`always_on` luôn nạp, `model_decision` AI tự chọn theo `description`, `glob` nạp khi file
  khớp `globs`, `manual` chỉ khi gọi) và tóm tắt `docs/rules/` (vẫn là nguồn đầy đủ, thắng khi lệch).
  `python scripts/sync-ai-rules.py` sinh `.claude/rules/` (always_on, glob → `paths:`), `.claude/skills/rule-<tên>/`
  (model_decision, gồm `rule-rule-audit`) và `.claude/commands/<tên>.md` (chỉ cho rule `manual`); checklist là
  `always_on`, không sửa tay file
  sinh ra. Đổi rule trong `docs/rules/` (hoặc quy trình/bảng kiểm) thì sửa rule AI tương ứng, chạy lại script, và
  cập nhật `CLAUDE.md`, `AGENTS.md`, `prompt.md` trong cùng lần; `--check` chạy trong `scripts/check-all.*`
  (rule chung mục 4).
- **Skill project**: `tnx-start-task` cho việc mới, `tnx-fix` cho lỗi, `tnx-review-code` cho lượt rà cuối do người dùng yêu
  cầu, cùng các skill hỗ trợ `tnx-create-plan`, `tnx-review-plan`, `tnx-test`, `tnx-refactor`, `tnx-review-security`, `tnx-i18n-audit`,
  `tnx-permission-audit`, `tnx-db-migration`, `tnx-commit-push`; mỗi skill đọc source, `docs/` và rule
  liên quan trước khi làm/sửa. Skill nội bộ ở `.agents/skills/`
  được liên kết sang `.claude/skills/`; skill ngoài cài qua CLI có nguồn/commit ở `skills-lock.json`. Chỉ
  `.claude/skills/rule-*/` do script rule sinh; chọn theo `.agents/rules/01-workflow.md`, ưu tiên `docs/rules/`.
  Đổi các skill project hoặc chuyên môn thì chạy `python scripts/check-workflow-skills.py` để kiểm trigger và bản Claude.
- **Không tự thao tác Git và không tự gợi ý commit**: không tạo nhánh, commit, push, merge, xóa nhánh **và không tự
  gợi ý nội dung commit ở cuối task** (kể cả `tnx-create-plan`, `tnx-review-plan`, `tnx-review-code`, `tnx-review-security`,
  `tnx-start-task`, `tnx-fix`...) khi chưa được người dùng yêu cầu rõ; làm trên nhánh hiện tại. Chỉ soạn nội dung commit
  theo [docs/rules/git.md](docs/rules/git.md) trong khối `text` để dán vào VS Code khi được yêu cầu (skill
  soạn commit theo yêu cầu), và chỉ thực hiện commit + push khi người dùng gọi (skill `tnx-commit-push`). Tuyệt đối không thêm dòng
  ghi công nguồn bên ngoài như `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` hay `Generated with ...` vào
  commit.
- **Một file một đơn vị**: mỗi class, component, hook một file (kể cả phần không export). Ngoại lệ: file APIView
  chứa `XxxView` + `XxxObjectView`; file model chứa model + enum của chính model đó; `shares/components/ui/*` của
  shadcn; export đặc biệt của Next trong `page.tsx`/`layout.tsx`. Class lồng trong class cha (`Meta`, enum trong
  model) được chấp nhận ở toàn hệ thống. Chi tiết: rule backend §2.2, rule frontend §2.1.
- **Component và view chia theo model**: `components/<nhóm>/<tên>.tsx` + `components/<nhóm>/hooks/use-<tên>.ts`,
  `views/<nhóm>/<tên>-view.tsx`; `<nhóm>` = model BE (trùng `services/<nhóm>.service.ts`), màn không gắn model thì
  theo chức năng (`auth`, `current-user`, `reader`, `dashboard`, `shell`...). Không có file ở gốc
  `components/`/`views/`, không có `components/hooks/` cấp gốc, không có `views/hooks/`, không có nhóm
  `shared`/`common` (dùng chung → nhóm dùng nhiều nhất; toàn app → `shares/`). View chỉ gọi `usePermission`,
  `useTranslations`, `useEditMode` (rule frontend §2, `tests/unit/module-structure.test.ts`).
- **Đổi OpenAPI thì sinh lại kiểu API**: đổi route, view, serializer, `@extend_schema`, `help_text`, mã lỗi —
  **hoặc chỉ docstring của class view / method HTTP** (drf-spectacular đưa vào mô tả OpenAPI) — thì chạy
  `pnpm api:types` ngay trong lần đó và commit `frontend/src/shares/types/api-schema.gen.ts`; CI đỏ nếu lệch
  (rule backend mục 6).
- **Đúng lớp ở mọi điểm vào**: view, task, command, signal, middleware, authentication, permission, recorder chỉ gọi
  service, không gọi repository/ORM. Service/repository được dùng phải khai trong `__init__` (`self.<tên>_service`),
  không gọi `XxxService().method()`/`XxxService.method()` trong method (rule backend §1, §4, §5.2).
- **Mở file nào, kiểm rule file đó**: thấy vi phạm trong file đang mở/sửa thì sửa luôn và ghi vào báo cáo; sửa lan
  sang nhiều file hoặc đổi contract API thì báo trước.
  Trong review code: tự sửa lỗi đơn giản, cục bộ và ít rủi ro; lỗi phức tạp ghi finding/hướng sửa, không sửa lan.
- **Dùng common có sẵn, giữ danh mục cập nhật**: tra [docs/common-catalog.md](docs/common-catalog.md) trước khi
  viết; đã có thì dùng, gần giống thì mở rộng, không viết bản thứ hai. Thêm/đổi tên/xóa/đổi công dụng common
  (`app/core/`, `src/shares/`, phần dùng chung của `system`/`manage-app`) thì sửa danh mục trong cùng lần
  (rule chung mục 3.3).
- **SVG để trong `public/`, gọi theo đường dẫn**: lưu `frontend/public/<nhóm>/<tên>.svg`, hiển thị bằng
  `<Image src={ICON_PATHS.google} />` (hằng ở `shares/lib/asset-paths.ts` hoặc `constants/asset-paths.ts` của module);
  không viết `<svg>`/`<path>` trong `.tsx`, không component bọc SVG nội tuyến, không data URI SVG (rule frontend §3.2).
- **Không tiền tố `toannx` trong tên kỹ thuật**: tên cookie, key localStorage/sessionStorage, tên biến/hằng giữ
  các key đó, header, query/cache key, biến môi trường không có `toannx_`/`toannx-`/`toannx:`/`TOANNX_`
  (`access_token`, `novel_reader_settings`, `READER_SETTINGS_KEY`). Tên dự án chỉ ở nội dung hiển thị, domain,
  tên DB, dữ liệu seed (rule chung mục 3).
- **Bí mật dùng `DJANGO_SECRET_KEY` khi hệ thống tự tạo và tự kiểm**: ký token, băm, mã xác minh nội bộ dẫn
  xuất từ `DJANGO_SECRET_KEY` (`django.core.signing` / `salted_hmac`, salt riêng từng mục đích), không thêm biến
  env bí mật mới. Bí mật bên thứ ba cấp cho cả hệ thống (OAuth secret, `CRON_SECRET`, khóa R2, service account
  Firebase, bot Telegram chung `TELEGRAM_BOT_TOKEN`, khóa AI `XKIRO_API_KEY`) dùng biến riêng; bí mật bên thứ ba của từng người dùng (token SePay) và bí mật Két sắt cá nhân (`VaultItem`) lưu DB mã hóa
  bằng `SecretCipher`, không qua env; không đưa `DJANGO_SECRET_KEY` ra ngoài; không ghi bí mật thật vào
  `.env.example` (rule chung mục 5).
- **Quyền thành viên khai trong class quyền**: mỗi `XxxPermission` tự khai `MEMBER = (READ, CREATE, ...)`,
  `module.py` gom `member_permissions=(*XxxPermission.member(), ...)`; không khai bằng chuỗi/mẫu `*`; `MEMBER` không
  chứa `manage_all`/`read_private`. Phạm vi "của mình" đến từ việc thiếu `manage_all` (rule backend mục 9,
  [docs/features/permission-scope.md](docs/features/permission-scope.md)).
- **Ẩn/khóa theo quyền ba tầng**: menu ẩn mục thiếu quyền `read` (module hết mục thì ẩn); View trả `ForbiddenView`
  khi thiếu quyền trang; trang chi tiết mặc định chỉ xem (`useEditMode` + `EditModeProvider`, nút Sửa → `?mode=edit`),
  có `read` mà không `update` thì không sửa được. Mỗi class quyền BE một file quyền FE cùng tên (rule frontend §3.1).
- **Cột Thao tác luôn có Xem / Sửa / Xóa**: luôn truyền `onView`/`onEdit`/`onDelete`, thiếu quyền khai ở
  `can={{ update, delete }}` để nút mờ + tooltip, không ẩn nút; ngoại lệ (phiên, thông báo chung, tỷ giá, nhật ký,
  thư viện file) ghi ở [docs/features/table-actions.md](docs/features/table-actions.md) (rule frontend §3.1).
- **Chọn nhiều và thao tác hàng loạt**: bảng có Xoá thì bắt buộc có cột chọn + Xoá hàng loạt; tài nguyên có cờ
  boolean bật/tắt thì có Đổi trạng thái hàng loạt. BE bật `bulk_delete_enabled` / `bulk_update_serializer_class`;
  FE dùng common `useBulkActions` + `createBooleanBulkStatus`; bảng không có thao tác thì cột Thao tác tự ẩn
  (rule backend mục 9, rule frontend §3.1, `tests/unit/table-conventions.test.ts`).
- **Sidebar không nhãn module thừa**: nhóm chỉ một module thì không hiện nhãn module IN HOA (rule frontend §4.1).
- **Menu module chia cụm**: module hơn 5 mục khai `section` cho mọi mục, mục cùng cụm liền nhau; sidebar thu gọn
  có vạch ngăn giữa cụm, tooltip "Cụm › Mục" (rule frontend §4.1).
- **File công khai/riêng tư**: ảnh hiển thị cho khách (avatar, logo QR, ảnh trang công khai) bắt buộc công khai;
  chứng từ/hóa đơn/CSV/XLSX/XML bắt buộc riêng tư; API không bao giờ trả URL storage của file riêng tư (chỉ
  `/attachments/{id}/content`) (rule chung mục 5.2).
- **Tài liệu `docs/` cập nhật cùng lần sửa**: đổi model/quyền/route/sự kiện/webhook của module →
  `docs/modules/<module>/README.md`; đổi cách một chức năng chạy → `docs/features/<chức-năng>.md`; module mới thêm
  thư mục `docs/modules/<module>/`; kế hoạch triển khai lưu theo ngày lập ở `docs/plans/<YYYY>/<MM>/<DD>/`
  (không đặt file ở gốc `docs/plans/`) (rule chung mục 4).
- **Sổ theo dõi rà soát code (`docs/audit/code-audit-tracker.md`)**: các skill thêm/sửa file (`tnx-start-task`, `tnx-fix`,
  `tnx-refactor`, `tnx-test`, `tnx-db-migration`, `tnx-create-plan`, `tnx-review-plan`) ghi nhận ngày thay đổi qua
  `uv run --no-project python scripts/audit_tracker.py mark-changed --files ...`; 3 skill rà soát chuyên trách (`tnx-review-security`, `tnx-i18n-audit`, `tnx-permission-audit`) mặc định gọi `list-pending --axis <trục>` để chỉ kiểm
  các file mới đổi / `NEEDS_CHECK` (cùng caller/contract liên quan), rồi đóng dấu `mark-checked` sau khi đạt
  (chỉ quét toàn repo khi người dùng yêu cầu). Hai skill code lấy phạm vi Git diff/global theo tên và báo kết quả rà tĩnh; tracker không buộc chạy test/UI (rule chung mục 4).
- **Thông báo chỉ qua `NotificationService.notify`**: sự kiện khai `scope`/`audience`/`permission` trong
  `ModuleDescriptor.notification_events`; sự kiện `OWNER` phải truyền `recipient`; không tự gửi email/Telegram/push.
  Request không bao giờ gọi FCM/SMTP/Telegram: `notify` chỉ ghi outbox rồi đá QStash sau commit (cron là lưới an
  toàn); mọi lời gọi dịch vụ ngoài đều có timeout. Khi gửi/phân giải kênh nhiều người dùng (`NotificationService._create`,
  `NotificationPreferenceService.resolve`/`resolve_explicit`, cron), bắt buộc chia lô theo `NOTIFICATION_BULK_BATCH`
  (500 bản ghi/lô), không `for user in users:` xử lý dồn một cục (rule backend mục 9).
- **Ngân sách gói free**: Redis (`CacheService`) chỉ để tăng tốc (PostgreSQL vẫn là nguồn gốc, Redis lỗi → dự phòng,
  không 500); chỉ cache dữ liệu công khai; lượt khách và cron không chạm Neon khi cache/mốc còn hiệu lực. Xem
  [docs/architecture/infrastructure.md](docs/architecture/infrastructure.md) trước khi thêm việc tốn
  DB/Redis/R2/function (rule backend mục 9).
- **URL quản trị có tiền tố module**: `/quan-tri/<module-vi>/...` (en `/admin/<module-en>/...`), ví dụ
  `/quan-tri/he-thong/nguoi-dung`, `/quan-tri/truyen/tac-gia`; chỉ sửa `<M>_PATHNAMES`, pathname nội bộ và thư mục
  `app/` giữ nguyên; sửa URL trong E2E/tài liệu cùng lần (rule frontend mục 1).
- **Webhook/callback khai trong `ModuleDescriptor`** (`webhooks=`, `callbacks=`) để hiện ở Hệ thống → Webhook /
  Callback; sửa endpoint là sửa khai báo cùng lần. URL không hardcode domain: `build_backend_url` (backend),
  `get_frontend_origin` (FE) (rule backend mục 8).
- **File env**: `.env.local` = local + pytest (PostgreSQL local, lưu file filesystem, không khóa R2, email console),
  `.env` = production (toannx.com / api.toannx.com), `.env.example` = đủ mọi biến kèm chú thích tiếng Việt. Backend
  có `.env.local` thì chỉ đọc file đó; `backend/conftest.py` tắt R2/Cloudflare/Firebase trong test và dừng nếu DB test
  không ở local (rule chung mục 5).
- **Biến môi trường luôn có trong `.env.example`**: thêm/đổi/xóa biến thì cập nhật `backend/.env.example` hoặc
  `frontend/.env.example` cùng lần, mỗi biến có chú thích tiếng Việt có dấu (dùng làm gì, lấy ở đâu, để trống
  thì sao), bí mật để trống; biến production ghi thêm vào `docs/guides/deployment.md` (rule chung mục 5).
- **Chỉ kiểm tra phần đã sửa**: format/lint/typecheck file đã sửa và test liên quan (BE đúng file
  `test_<resource>_<action>_api.py`, FE đúng file Vitest/spec E2E của luồng). Chạy toàn bộ (`scripts/check-all.*`,
  `pnpm e2e` đầy đủ, `uv run pytest`/`pnpm test` không chỉ định file) chỉ khi người dùng yêu cầu, kể cả khi sửa
  nhiều file (rule chung mục 7).
- **Chọn workflow theo câu chat**: lên kế hoạch/viết plan vào `docs/plans/<YYYY>/<MM>/<DD>/` → `tnx-create-plan`;
  review/thẩm định plan trong `docs/plans/<YYYY>/<MM>/<DD>/` → `tnx-review-plan`; task/tính năng mới → `tnx-start-task`; sửa lỗi/regression/test fail → `tnx-fix`;
  người dùng yêu cầu review code cuối → `tnx-review-code` (rà tĩnh, tự sửa lỗi đơn giản và báo lỗi phức tạp). Yêu cầu tự tạo test/chụp ảnh Playwright/monkey test → `tnx-test`; tái cấu trúc code → `tnx-refactor`;
  audit bảo mật kèm giả lập tấn công và file xác nhận trong `docs/` → `tnx-review-security`; rà thiếu i18n → `tnx-i18n-audit`;
  rà ma trận quyền BE–FE → `tnx-permission-audit`; thiết kế model/migration → `tnx-db-migration`; soạn gợi ý nội dung
  commit → soạn commit theo yêu cầu; kiểm tra/tái lập đầy đủ cổng GitHub CI, stage, commit và push khi được gọi → `tnx-commit-push`. Chỉ một workflow chính; thêm
  skill chuyên môn theo phần việc. Yêu cầu audit bảo mật/code an toàn → `security-best-practices`; rà hiệu năng Django
  → `django-perf-review`; đo tốc độ trang/Core Web Vitals → `web-perf`; viết/sửa unit test FE → `vitest`;
  viết/sửa E2E spec → `playwright-best-practices`;
  mở UI thật → `playwright-cli`. Khi sửa xác thực, quyền, webhook, URL ngoài hoặc file riêng tư, kiểm ranh giới
  tin cậy và test nhánh từ chối liên quan. Khi sửa đường nóng, đo query/request/cache trước khi kết luận hiệu năng.
  Skill ngoài không ghi đè `docs/rules/` và không cho phép chạy toàn bộ test khi chưa được yêu cầu.
- **Xác minh UI sau khi sửa**: dùng `ui-ux` khi phân tích/thiết kế, `web-design-guidelines` để rà
  accessibility/UX, `vercel-react-best-practices` khi viết/review React/Next.js; tạo hoặc cập nhật test liên quan.
  Dùng `playwright-cli` mở UI thật, chụp ảnh và xem lại, kiểm responsive, trạng thái, tương tác, console và network.
  Nếu không mở được UI thì báo rõ phần chưa kiểm; không chạy toàn bộ E2E nếu chưa được yêu cầu.
- **Chạy test Backend trên PostgreSQL local**: khi chạy test backend (`pytest`), `DATABASE_URL` bắt buộc trỏ về
  PostgreSQL local (`postgresql://postgres:123456@localhost:5432/toannx?sslmode=prefer`, user `postgres`, pass `123456`),
  không trỏ tới DB cloud/server (Neon) để tránh quá lâu và timeout; luôn chạy với `--reuse-db`
  (`uv run pytest --reuse-db ...`).
- Làm đúng phạm vi, không thêm dependency khi chưa được đồng ý; docstring/comment tiếng Việt.
- **Mọi phản hồi cho người dùng bằng tiếng Việt có dấu**: cập nhật, câu hỏi, lỗi và báo cáo cuối, kể cả khi skill
  viết tiếng Anh; giữ nguyên tên file, mã, API và lệnh. Chưa kiểm được trên giao diện thật thì nói rõ.
- **Màu và dialog**: class màu ngữ nghĩa phải có token `--color-<tên>` trong `globals.css`
  (`tests/unit/theme-tokens.test.ts`); ưu tiên thang Tailwind thay giá trị tùy ý; `DialogContent p-0` thì
  `DialogFooter` thêm `mx-0 mb-0`; dialog có tab cao cố định, chỉ thân cuộn (rule frontend §3.1.1, §4.0). Form/trang có Tab chính (`PageForm`, `PortalProfile`...): đồng bộ URL query param `?tab=...` qua `useTabState` (`window.history.replaceState`). Bảng/danh sách/bộ lọc: bắt buộc lưu toàn bộ phân trang (`page`, `pageSize`), tìm kiếm (`search`), sắp xếp (`ordering`), bộ lọc (`filterKeys`) và khoảng ngày/năm vào URL query params qua `useTableState` hoặc `window.history.replaceState` (F5 không mất filter/trang). Slug công khai (`Page`, `ShortLink`) hỗ trợ giữ nguyên chữ hoa chữ thường kiểu `ToanToChill` (`preserveCase: true`).
- **Hủy request**: truyền `signal` của React Query cho `apiClient`, không tự abort `fetch` (rule frontend mục 5).
- **Không viết chuỗi định danh gộp dấu chấm / mã thô**: Backend `@rate_limit`, `action_rate_limits` và `settings.RATE_LIMITS` bắt buộc dùng `StrEnum` (`CoreRateLimitKey` hoặc `<Module>RateLimitKey` trong `constants/<m>_rate_limit_key.py`), bên trong tách từng phân đoạn `.` bằng `ModuleCode.<M>`, hằng nhóm (`_CRON = "cron"`…) và `RateLimitAction.*` (`test_module_conventions.py`). Frontend dùng `<M>_SCOPE` (từ `constants/query-keys.ts`) + `createResourcePermissions` + `PERMISSION_ACTION` trong `permissions/*-permission.ts`, không viết chuỗi quyền/queryKey/mã lỗi thô trong component/hook (`code-conventions.test.ts`).
- **Tự động cập nhật rule khi người dùng đặt quy tắc mới**: khi người dùng trong chat yêu cầu một quy chuẩn, ràng buộc hoặc cách làm mới chưa có trong `docs/rules/`, tự động cập nhật đồng bộ ngay trong cùng lần làm việc vào `docs/rules/`, `.agents/rules/`, `AGENTS.md`, `CLAUDE.md`, `prompt.md` (kèm test quy ước nếu kiểm tự động được) và chạy `python scripts/sync-ai-rules.py` (`--check`) để các lần sau không phải nhắc lại.
- **Tool Trợ lý AI hiểu model, luật ép bằng code**: mô tả/enum/giới hạn tham số tool sinh từ metadata model (`AssistantToolSpecBuilder` + `ASSISTANT_TOOL_MODELS`, `test_assistant_tool_specs.py`); tùy chọn người dùng phải tự quyết khi tạo mới (nhắc trước, lặp lại, kiểu mở link, mật khẩu, chu kỳ, bảo hành...) chỉ khai tên field trong `ASSISTANT_ASK_FIELDS` để engine nháp chung (`AssistantDraftService`) tự hỏi bằng nút chọn — không viết hàm/spec riêng cho từng tool, không dựa lời dặn prompt; URL/số liệu trả lời lấy từ dữ liệu server (`AssistantResultCardBuilder`, `AssistantReplyGuard`) (rule backend §9).
- **Client Portal ẩn tài nguyên vận hành Admin (kể cả khi user có quyền Admin)**: tài nguyên/mẫu hệ thống phục vụ quản trị hoặc xác thực hệ thống (như `EmailTemplate` nhóm `AUTH` — xác minh email, đặt lại mật khẩu, lời mời — và `NOTIFICATION`) tuyệt đối không hiển thị ở Client Portal, kể cả khi tài khoản đang đăng nhập có quyền Admin/`manage_all`; API và UI Portal chỉ trả/lọc dữ liệu `PERSONAL` của chính user cùng mẫu được phép dùng cho Portal (`FEEDBACK_THANKS`, `CUSTOM`).
- **Trợ lý AI chỉ dữ liệu cá nhân, tri thức RAG**: Trợ lý chỉ thao tác dữ liệu cá nhân Client Portal kể cả superuser/`manage_all`; yêu cầu quản trị (tài khoản người dùng, vai trò, phân quyền, cấu hình, nhật ký, webhook, dữ liệu người khác) bị `AssistantScopeGuard` từ chối bằng code trước LLM/tool, mọi tool lọc owner (test `test_assistant_superuser_personal_scope.py`, `test_assistant_scope_guard.py`). Chức năng Client Portal mới cập nhật `backend/app/workspace/knowledge/client_portal/*.md` (tri thức tự nạp lại sau mỗi `migrate` qua `post_migrate`; chỉ sửa `.md` thì chạy `sync_assistant_knowledge`). Dữ liệu Portal không có tool riêng khai một dòng trong `assistant_record_resources.py` để dùng tool chung `list_my_records`/`update_my_record` (validate bằng serializer API, lọc owner), xóa thêm vào `DELETE_RESOURCE_PERMISSION_MAP`; danh mục dùng chung (đường dẫn giữa) chỉ tạo khi có quyền RBAC. Tool tạo/sửa luôn trả link xem lại Portal và nhớ bản ghi vừa thao tác (`assistant_record_links.py`) để sửa tiếp bằng `update_*`, không xóa rồi tạo lại. Chip/ô trả lời nhanh trong chat Trợ lý là ngoại lệ duy nhất của chuẩn `h-10` (rule backend §9, frontend §3.1).
- **`ADMIN` toàn quyền & 1 Bot Telegram ENV chung**: `ADMIN` (`is_superuser` / `manage_all`) luôn full quyền xem/sửa/xóa mọi dữ liệu trong hệ thống kể cả bản ghi cá nhân của người khác (chỉ giữ chốt an toàn như `is_not_self` / `ACCOUNT_LAST_SUPERUSER`). Toàn hệ thống dùng **1 Bot Telegram chung** cấu hình qua ENV (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME` hiển thị ở UI qua `TelegramBotService`), không lưu bot token riêng theo user; nhóm/chat nhận tin do từng user tự cấu hình. Endpoint/key AI ở ENV; danh mục, model chính và chuỗi **fallback tuần tự** chỉ lấy Setting private `workspace_ai_models` do Admin chọn, kiểm khả dụng/tool/gói trước khi gọi; không dùng model/fallback ENV. Trang công khai/custom page (`/p/[slug]`) chuẩn Light/Dark theo token hệ thống. `scripts/dev.bat` tự giải phóng cổng `8001`/`3001`, cài dependency (`uv sync`, `pnpm install`) và dừng đồng thời cả hai server.
- **ViewSet chỉ đọc mở `post` cho bulk** thì khai `"create": DENY`; xoá model không có `deleted_at` bằng
  `hard_delete` có lý do; field unique ngắn dùng `UniqueConstraint` có điều kiện (rule backend mục 9).
- **Chuẩn Next.js và primitive shadcn**: hiển thị ảnh bắt buộc dùng `<Image />` từ `next/image` (cấm `<img>` trần); thẻ liên kết bắt buộc dùng `<Link />` từ `@/i18n/navigation` (kể cả link ngoài với `href={url as never}`; `next/link` chỉ dùng ngoài `[locale]` như `app/not-found.tsx`; cấm `<a>` trần); hằng số dùng chung (locale, timezone, tiền tệ, phân trang, ID toast) lấy từ `shares/constants/` và `shares/lib/number-format.ts` (`tests/unit/code-conventions.test.ts`); mọi UI primitive (`Button`, `Checkbox`, `Input`, `Label`...) lấy từ `@/shares/components/ui/`; cấm toàn bộ thẻ HTML trần tương tác (`<button>`, `<input>`, `<select>`, `<textarea>`, `<a>`, `<img>`); **mọi tooltip bắt buộc dùng `AppTooltip` / shadcn `Tooltip`, cấm thuộc tính HTML `title=` thô** trên thẻ DOM hoặc primitive (`code-conventions.test.ts`).
- **Chuẩn hiển thị người dùng và thời gian**: người tạo/chủ sở hữu/người dùng trên toàn hệ thống (bảng, bộ lọc, nhật ký, tệp, menu, hồ sơ) hiển thị **`fullname (username)`** (ví dụ `Nguyễn Xuân Toàn (toannx)`), thiếu `fullname` thì chỉ **`username`** qua `formatUserDisplayName` / `formatOwnerDisplayName` (`shares/lib/user-display.ts`). Mốc thời gian (`Cập nhật`, `Tạo lúc`, nhật ký, hoạt động, tệp, phiên, chat…) hiển thị **`dd/MM/yyyy HH:mm:ss (<thời gian đếm>)`** qua `<TimestampText />` (`shares/components/common/timestamp-text.tsx`) hoặc `formatDateTimeWithRelative` (`shares/lib/date-time-format.ts`); cột chỉ có ngày hiển thị **`dd/MM/yyyy`** qua `formatExplicitDate` (`code-conventions.test.ts`, rule frontend §3.1).
- **Tab lịch sử thay đổi (`JournalTracker`) & nút `Quay lại` cố định khi đổi tab**: mọi model BE kế thừa `JournalTracker` (`history_enabled = True`) khi có trang chi tiết/chỉnh sửa (`[id]/page.tsx`, cả Admin và Client Portal) **bắt buộc** hiển thị tab **`Lịch sử thay đổi`** (`?tab=history` qua `RecordDetailTabs` hoặc tab ngang hàng trong form đa tab như `PageForm`) sử dụng common `RecordHistoryView` → `RecordHistory` → `ActivityTimeline` (có lọc loại thao tác, `"Xem hoạt động cũ hơn"`, chip `+`/`-`, dịch tên trường và giá trị enum qua `journal-field-prefixes.ts` và `journal-value-prefixes.ts`). Mọi `<FormPage>` có tab bắt buộc truyền `backHref` và dùng `<FormBackButton />` trong `<FormActions>` (hoặc đặt `<FormActions>` ngoài `</Tabs>`) để nút `Quay lại` không bị mất khi chuyển tab (rule frontend §3.1, `form-page-header.test.tsx`).
- **Tải dữ liệu 100% phía Client (cấm gọi API ngầm ở SSR)**: mọi trang (kể cả trang công khai như link rút gọn `/s/[slug]`, custom page `/p/[slug]`) bắt buộc gọi API lấy dữ liệu ở phía Client thông qua React Query (`useQuery`) + `service` + `apiClient`. Cấm dùng Server Component gọi API ngầm (`serverApiGet`/`backendFetch`/`fetch` ngầm ở server Next.js) để render trang; `page.tsx` chỉ nhận params và render View. Bắt buộc có API call hiển thị trực tiếp trên tab Network của DevTools trình duyệt để phục vụ việc debug lỗi, đồng thời tránh lỗi mạng/WAF/Cloudflare chặn giữa các serverless functions (rule frontend §1, §5).
- **`graphify update .` chỉ chạy khi thay đổi lớn** (thêm/xóa/gộp module, đổi cấu trúc thư mục, di chuyển/đổi tên
  khoảng 10 file trở lên, refactor kiến trúc) **hoặc graph đã cũ** (`graphify-out/graph.json` quá 7 ngày, hay
  `graphify query` trả về file/symbol không còn). Sửa nhỏ thì không chạy.

- **Lịch âm/dương nội bộ và API ngoài**: lịch Việt Nam UTC+7 qua `LunarCalendarService` dùng `lunar-vn`, không tự viết công thức thiên văn và không gọi API lịch bên ngoài; giới hạn nhập khớp thư viện. Lặp tính cả tháng thường và tháng nhuận cùng số; ngày 30 mặc định nhắc cuối tháng nếu chỉ có 29 ngày, giữ ngày gốc. Thêm/đổi/xóa điểm gọi ngoài (kể cả SDK/ảnh/script/iframe) cập nhật `docs/architecture/external-api-inventory.md`, không ghi bí mật.
- **Shortcut danh mục gọn, dùng chung**: một icon `+` mở một màn danh sách duy nhất; thêm ở đầu danh sách; bấm Sửa thì form xuất hiện ngay tại dòng đó, hai icon bút/thùng rác đổi thành ✓ Lưu và × Hủy bên phải. Dòng đang sửa có nền/viền nhận diện, không đổ dữ liệu lên form thêm và không lặp nút lưu ở footer. Chỉ một dòng sửa tại một thời điểm; Enter gửi form, Escape hủy nháp tại dòng (không đóng popup), không tự lưu khi blur. Lỗi giữ nháp và hiện ngay tại dòng; đang lưu khóa thao tác gửi/hủy nhưng giữ focus ô nhập. Lưu thành công hoặc hủy trả dòng về chế độ xem và focus về nút Sửa của dòng; popup vẫn mở. Chỉ field cơ bản, ô nhập và nút cùng một hàng khi đủ chỗ; không hiện nhóm nghiệp vụ nền, checkbox cho phép hoặc trường phạm vi. Danh mục dùng chung toàn hệ thống: ai có quyền Thêm/Sửa/Xóa tương ứng thì thao tác, kể cả mục mặc định; không giới hạn theo người tạo. Không thêm cơ chế cá nhân/hệ thống cho shortcode. Dữ liệu nghiệp vụ Portal (nhắc việc, tài sản, thu nhập, hóa đơn…) vẫn giữ phạm vi riêng. Khi lưu không disable ô đang gõ làm mất focus; sau thêm focus về ô tên; chọn Sửa focus vào ô tên của chính dòng.

## Thêm module mới (ví dụ `links`) — chỉ khai báo theo base

Backend:
1. `uv run python manage.py startapp links app/links`; `apps.py` kế thừa `CoreModuleConfig`
   (`default = True`, `name = "app.links"`, `label = "links"` = mã module).
2. `permissions/<model>_permission.py` (PermissionCatalog cho từng model riêng biệt, mỗi model 1 file, không gộp chung; mỗi quyền có name + description; mã dạng `<module>.<resource>.<action>`),
   `constants/<module>_error_code.py` (StrEnum mã lỗi riêng, thêm bản dịch FE — test bắt nếu thiếu), `module.py`
   (`ModuleDescriptor(..., permissions=(*ModelAPermission.all(), *ModelBPermission.all()), dependencies=..., cleanup_tasks=..., notification_events=...)`;
   `notification_events` là các `NotificationEventDefinition` mã `<module>.<resource>.<event>` module có thể phát;
   `webhooks`/`callbacks` là `WebhookDefinition`/`CallbackDefinition` của endpoint bên thứ ba gọi/chuyển về).
   Module có quyền phải khai `member_permissions=(*ModelAPermission.member(), ...)`; quyền thành viên khai ở
   `MEMBER = (...)` trong từng class quyền (không gồm `manage_all`/`read_private`).
   Module mới tự có vai trò `<MÃ_MODULE>_MANAGER`/`_VIEWER`/`_MEMBER` khi chạy `uv run python manage.py seed_roles`
   (không khai vai trò riêng trong code).
3. Model kế thừa `CoreModel`; muốn có lịch sử thay đổi thì thêm `JournalTracker` **trước** `CoreModel`
   (`class Link(JournalTracker, CoreModel)`, tùy chọn `journal_fields`/`journal_masked_fields`). Index owner có
   điều kiện `deleted_at IS NULL`. `makemigrations`.
4. Repository kế thừa `CoreRepository`, chỉ ghi đè `get_queryset` bằng `super().get_queryset()` +
   `select_related`/`prefetch_related` đủ cho serializer (base đã ẩn bản xóa mềm; không N+1). Xóa mặc định là xóa
   mềm; chỉ gọi `hard_delete` khi thực sự cần.
5. Service kế thừa `CoreCrudService`: khai `owner_field`, `manage_all_permission`, `owner_quota_setting` nếu là tài
   nguyên có owner; chỉ ghi đè `create`/`update`/`delete` khi có luật nghiệp vụ. Owner, 404 cho bản của người khác,
   bản đã xóa mềm, bulk trong transaction đều có sẵn.
6. ViewSet kế thừa `CoreModelViewSet`: serializer, `filterset_class` (bộ lọc `Core*InFilter` nhiều giá trị),
   `search_fields`, `ordering_fields`, `bulk_update_serializer_class`/`bulk_delete_enabled`, `history_enabled`,
   `action_permissions` (mọi action phải có rule — mặc định 403), `action_rate_limits` (khóa trong
   `settings.RATE_LIMITS`). API khác dùng `CoreApiView` + `@require_permission` (+ `@rate_limit`, `@validate_request`);
   công khai/chỉ đăng nhập thì ghi đè `permission_classes` theo bảng trong `core_api_view.py`. Không tạo lớp view nền.
7. `INSTALLED_APPS`, `config/urls.py`, `migrate` (quyền tự đồng bộ). Test trong `tests/`: **mỗi endpoint đúng 1 file test riêng biệt**
   (`test_<resource>_<action>_api.py`), tuyệt đối không gộp chung các action CRUD theo model, tuyệt đối không tách quyền ra file riêng;
   mỗi file test endpoint phải bao phủ đủ: `full_data`, `min_data`, `validation_errors`, quyền (`unauthenticated` 401, `forbidden` 403),
   `owner_isolation` (nếu có owner: 404 cho người khác, `manage_all` được phép), response envelope `{success, data, meta}` và status code chuẩn +
   một dòng trong `core/tests/test_list_query_count.py` cho endpoint danh sách (quên là test đỏ).
   Model khai trong `models/<model>.py`; enum của field lồng trong model (`class Status(models.TextChoices)`) hoặc
   khai cạnh model trong cùng file (ngoại lệ chỉ cho file model); enum dùng chung ở `constants/`. Mỗi serializer một file.
   Task, command, signal, middleware... chỉ gọi service (không repository/ORM); mọi service dùng trong view/service
   (kể cả `AuthCookieService`) khai trong `__init__`.
   Khóa `action_rate_limits` phải có trong `settings.RATE_LIMITS` (test quy ước kiểm). API công khai hoặc chỉ
   cần đăng nhập phải thêm tên view vào `core/tests/test_endpoint_access.py` (test gọi thật mọi route).
   `spectacular --validate --fail-on-warn` phải sạch.

Frontend:
1. `src/modules/links/{views,components,hooks,services,constants,schemas,types,messages}` + `navigation.ts`.
   `constants/api-endpoints.ts` chỉ khai path gốc của tài nguyên; `constants/query-keys.ts` dùng
   `createResourceKeys`; `constants/routes.ts` (`LINKS_ROUTES`, `LINKS_PATHNAMES`).
2. Service một file một model BE: `{ ...createCrudService<...>(LINKS_API_ENDPOINTS.links), /* method riêng */ }`.
   Hook: `useListQuery`, `useQuery`, `useResourceMutation` (toast + invalidate chuẩn) — không tự viết handler.
   Mỗi hook một file `hooks/use-<tên>.ts`; mỗi component một file trong `components/<model>/`
   (`components/link/link-table.tsx`), hook của component ở `components/<model>/hooks/`; view ở `views/<model>/`.
   Chi tiết bản ghi: component `<model>-profile.tsx` tự tải dữ liệu, View chỉ kiểm quyền và ghép.
3. Bảng `DataTable` + `useTableState`, cột Thao tác luôn Xem/Sửa/Xóa (`onView`/`onEdit`/`onDelete` + `can`);
   trang chi tiết chỉ xem mặc định (`useEditMode` + `EditModeProvider`); một form cho tạo/sửa/xem (`FormPage` + `FormLayout` + `FormSection` +
   `FormActions`, cụm phải header luôn đặt `[...phụ] [Quay lại] [Sửa/Lưu/Tạo]` thống nhất trên Admin và Client; `Hủy` chỉ dùng trong dialog); tạo/sửa nhanh tài nguyên liên quan bằng `FormDialog` chứa đúng form đó. Soạn thảo dùng
   `TiptapEditor` (JSON), hiển thị bằng `TiptapContent`. Chi tiết: rule frontend mục 3.1.
4. Ghép vào `src/i18n/routing.ts`, `src/i18n/messages.ts`, `src/global.d.ts`, `ADMIN_MODULE_NAVIGATION`
   (`navigation.ts` khai `module`, `nameKey`/`descriptionKey`, `labelKey` là khóa đầy đủ trong namespace của module;
   hơn 5 mục thì mỗi mục khai `section: "<module>.navSections.<cụm>"`).
   `tests/unit/module-registry.test.ts` đỏ nếu quên chỗ nào.
   Chạy `pnpm api:types` khi đổi bất kỳ thứ gì đi vào OpenAPI (serializer, view, kể cả docstring của view/method); kiểu viết tay thêm một dòng vào `tests/unit/api-contract.test.ts`
   (hoặc dùng thẳng `ApiModel<"…Response">`). Model có `JournalTracker` thì thêm tiền tố nhãn field vào
   `system/constants/journal-field-prefixes.ts` (và giá trị enum vào `journal-value-prefixes.ts` nếu có). Lỗi tải bản ghi dùng `QueryErrorState`.
5. Module cùng cấp không import nhau: page ghép qua slot (`extensions`, `history`, `editorPlugins`).
   Lịch sử thay đổi: mọi model có `JournalTracker` trên trang `[id]` bắt buộc truyền `history={<RecordHistoryView path=".../{id}/history" fieldPrefix="links.fields" />}` vào tab `?tab=history` (`RecordDetailTabs`) và truyền `backHref` lên `<FormPage>` (`<FormBackButton />` trong `<FormActions>`).
6. Quy chuẩn UI & Tối ưu:
   - Hiển thị ảnh bắt buộc dùng `<Image />` từ `next/image` (không dùng thẻ `<img>` trần).
   - Thẻ liên kết bắt buộc dùng component `<Link />` từ `@/i18n/navigation` (kể cả liên kết ngoài `target="_blank"` với `href={url as never}`), hoặc bọc bằng `<Button asChild><Link href="...">...</Link></Button>`; tuyệt đối không dùng thẻ `<a>` trần hay import `next/link` trong module.
   - Mọi UI primitive (`Button`, `Checkbox`, `Label`, `Input`, `Dialog`, `Card`...) bắt buộc dùng từ `@/shares/components/ui/` (nếu thiếu thì tải bằng `pnpm dlx shadcn@latest add <name>`, không tự chế; không bọc button/checkbox vào thẻ `<label>`).
   - Tên tệp đính kèm (`original_name` / `alt_text`) phải cho phép người dùng đổi tên và cấu hình alt text.
   - Thanh thao tác hàng loạt (`TableBulkBar` / bulk bar chọn nhiều): bắt buộc thiết kế trên 1 dòng duy nhất (`min-h-12 w-full flex items-center justify-between gap-3 rounded-xl border px-3.5 py-1.5`), tuyệt đối không dùng container flex-col hoặc bọc trong thẻ `Card` gây tách 2 tầng và căn giữa; bên trái là badge số lượng + vạch chia + nút Bỏ chọn, bên phải là cụm nút hành động.

Tài liệu: thêm `docs/modules/links/README.md` (mục đích, model, quyền + `MEMBER`, màn quản trị theo cụm, sự kiện,
webhook/callback) và dòng mục lục ở `docs/README.md`.

Không cần sửa core hay IAM.


- **Ngoại lệ metadata SEO**: Ngoại lệ SEO công khai đã được duyệt: `generateMetadata` được đọc endpoint metadata công khai có cache để tạo title, description, canonical và preview mạng xã hội riêng từng slug. Không gửi cookie/token, không đọc nội dung riêng tư, không gọi endpoint resolve ghi lượt xem; timeout tối đa 5 giây và có metadata dự phòng khi lỗi. Nội dung trang vẫn tải hoàn toàn ở Client qua React Query.

- **Tiêu đề và footer**: tiêu đề trang có hậu tố `- ToanNX`, tránh lặp hậu tố ở metadata absolute; footer công khai cơ bản, sát đáy và không tạo khoảng trống thừa.

## Ngày/tháng và ô nhập nhiều giá trị

- Ngày/tháng nhập rời dùng common `DaySelect` / `MonthSelect`, giới hạn ngày đúng loại lịch (âm tối đa 30, dương tối đa 31); không cho nhập số ngày/tháng tự do.
- Ô nhập nhiều giá trị dùng `TagsInput` / `ChipListInput`: chip nằm trong cùng khung nhập, Enter hoặc dấu phẩy để thêm, dán danh sách phân cách bằng dấu phẩy/xuống dòng, xóa bằng nút × hoặc Backspace khi ô trống; không có nút Thêm riêng. Giữ kiểm tra giá trị, chống trùng, sắp xếp và xử lý bộ gõ IME; phần nhập sai phải được giữ để sửa.

- Select dùng common `SelectField` có tìm kiếm mặc định, gồm cả `DaySelect` / `MonthSelect` / `YearSelect`. Ô mở cao 40px; dropdown vừa nội dung khi ít mục hoặc lọc ít/rỗng, tối đa 320px và không vượt viewport; danh sách dài cuộn kết quả bên trong.

- **Sonner chỉ một nơi báo cho mỗi kết quả thao tác**: chỉ một `Toaster` ở `AppProviders`. `useResourceMutation` mặc định phát thành công/lỗi; form, bảng và callback cha không phát lại. Cần câu riêng thì truyền `success` vào mutation; chỉ dùng `success: false` khi nơi gọi chịu trách nhiệm báo (ví dụ thao tác nháp hoặc nhiều bước). Lỗi hiển thị theo field/root dùng `toastError: false`; không vừa để mutation báo lỗi vừa `toast.error` trong catch. Không dùng ID toàn cục, debounce hoặc giới hạn số toast để che lỗi gọi trùng; các thao tác độc lập vẫn được báo riêng. Test `toast-ownership.test.ts` quét mọi module và `resource-mutation-toast.test.tsx` kiểm số lần thông báo.

- **Cài đặt nội bộ (`Setting`) không được xóa**, kể cả Admin: bảng chỉ Xem/Sửa, không nút Xóa/chọn nhiều/xóa lô; API từ chối DELETE và không đăng ký bulk-delete. Telegram AI phải xác minh liên kết riêng một-một và dùng quyền/dữ liệu cá nhân của người gửi; nhóm không kế thừa dữ liệu chủ phòng. Tin AI tự nhiên phản hồi ngay trạng thái đang xử lý rồi sửa chính tin đó thành kết quả; kiểm quyền gửi/đọc nhóm thực tế trước khi bật nhận mọi tin.

- **Danh mục có CRUD/shortcut chỉ liệt kê bản ghi đã lưu DB**: không ghép enum hoặc chuỗi ngoài vào danh sách chọn như một danh mục thật. Mẫu mặc định phải seed DB; enum chỉ dùng ánh xạ nghiệp vụ. Snapshot cũ chưa có FK chỉ hiện nhãn giữ chỗ, không thành lựa chọn có thể chọn/tạo ngầm. Thêm/sửa chờ API thành công và dùng ID trả về; lỗi giữ nháp.

- **Review shortcode theo phạm vi**: global kiểm toàn bộ, git-diff kiểm mục bị đổi và caller/common bị tác động; không lấy tracker PASS để bỏ qua phần trong inventory, không tự lan sang phần độc lập.

- **Shortcut chỉ cho danh mục đơn giản 2–3 trường cơ bản**: tài nguyên nhiều cấu hình, quy tắc hoặc luồng phụ dùng trang quản lý riêng; không rút gọn hoặc ẩn trường để ép thành shortcut. Nền tảng thu nhập (`Platform`) chỉ có ô chọn có search trên form Thu nhập, không nút `+`/popup CRUD. Reviewcode phải kiểm điều kiện được phép có shortcut trước các bước CRUD.

- **Ngoại lệ đã chốt: `PagePath` và `ClassificationRule`** (quy tắc theo nền tảng) giữ popup quản lý với form đầy đủ dù vượt 2–3 trường. Giữ regex tester, quy tắc nháp, trạng thái và thứ tự khi luồng có dùng; không rút gọn trường. Vẫn áp dụng common, quyền CRUD, sửa tại dòng, Enter/Escape, giữ nháp/focus và một toast. Ngoại lệ chỉ cho hai tài nguyên này, không mở lại popup CRUD `Platform` trên form Thu nhập.

## Chuẩn phạm vi review và kho audit

Review code/UI/security/i18n/permission dùng tên gốc `tnx-*` để kiểm Git diff và hậu tố `-global` để kiểm toàn hệ thống. Không có hậu tố `-git-diff`. Review plan chỉ có `tnx-review-plan`: kiểm đủ case của plan được giao, không phân loại Git/global và không tự mở rộng sang mọi plan. Git diff sạch ở review mặc định phải lưu Không có thay đổi và dừng; không tự chuyển global. Phạm vi người dùng chỉ định được ưu tiên.

Mọi kết quả review, kể cả lượt sạch hoặc bị chặn, lưu trong `docs/audit/<trục>/<mode>/` (plan dùng `docs/audit/plan/`, không chia mode) theo mẫu `docs/audit/review-template.md`. Trước khi kiểm phải đọc báo cáo/finding cũ liên quan, chuẩn bị môi trường/quyền/dữ liệu/công cụ và inventory; cập nhật tiến độ, tái kiểm bằng chứng mới, ghi phần chưa kiểm và link vào `docs/audit/README.md`. Tracker ở `docs/audit/code-audit-tracker.md` chỉ là lịch sử, không thay thế phạm vi hoặc bằng chứng. UI/plan không tự mark-checked trục khác. Không tự chạy full suite/E2E hoặc Git vì có chữ global. Chi tiết và bảng lệnh tại `docs/audit/README.md`.

- **Review chuyên trách tự sửa theo skill**: UI/security/i18n/permission và review plan giữ hợp đồng sửa/tái kiểm riêng. Hai skill review code là ngoại lệ: mặc định rà tĩnh, tự sửa lỗi đơn giản và báo lỗi phức tạp; không tự mở rộng kiểm thử.

- **Giải phóng unique khi xóa mềm**: `CoreModel.mark_deleted` dùng hậu tố `_deleted_` kèm UUID mã hóa URL-safe (31 ký tự), tránh xung đột khi xóa mã dài cùng mili giây; chuỗi `_deleted_` trong dữ liệu nhập không chứng minh bản ghi đã xóa. Field quá ngắn dùng unique có điều kiện theo `docs/rules/backend.md`.

- Artifact `.json`/`.txt`/`.log`/`.csv` trong `docs/audit/` chỉ lưu local qua `.gitignore`, không đưa lên Git; giữ báo cáo Markdown. File đã tracked thì bỏ theo dõi đúng đường dẫn và giữ bản local.
