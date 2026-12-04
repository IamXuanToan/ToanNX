# CLAUDE.md

**Review code là rà tĩnh và sửa lỗi đơn giản**: `tnx-review-code` và `tnx-review-code-global` đối chiếu rule, tìm bug/lỗ hổng và tự sửa lỗi đơn giản đã rõ từ source: bản sửa cục bộ, ít rủi ro, giữ contract và kiến trúc. Lỗi phức tạp, liên quan quyết định nghiệp vụ, quyền/bảo mật nhạy cảm, migration hoặc phải kiểm chứng rộng thì báo finding/hướng sửa, không tự mở rộng xử lý. Sau sửa chạy kiểm tra tối thiểu đúng phần thay đổi; không mặc định dựng DB/server/tài khoản QA, tạo test hàng loạt, mở browser hay kiểm ma trận UI/quyền/locale/theme. Global quét inventory rồi đọc sâu phần rủi ro; phân biệt đã quét và đã đọc. Hoàn tất sau lượt rà, sửa lỗi đơn giản và báo lỗi phức tạp còn lại; không lặp kiểm–sửa vô hạn. Công việc sửa lớn hoặc kiểm thử chuyên sâu chỉ thực hiện khi được giao rõ.

**Kiểm UI từng màn/tab (`tnx-review-ui`)**: ưu tiên phạm vi người dùng; mặc định theo code Git diff gồm staged/unstaged/untracked và caller/common/API liên quan; không có code thay đổi thì bản git-diff ghi Không có thay đổi và dừng; muốn toàn hệ thống dùng biến thể global Admin/Portal/Public. Lập inventory, mở từng màn và bấm từng tab/tab lồng, kiểm dialog/form/bảng, desktop/mobile, theme/locale/quyền, xem ảnh và console/network; báo Đạt/Đã sửa/Chưa kiểm kèm bằng chứng. Không suy ra đạt từ đọc source hoặc vài màn mẫu, không tự chạy full suite/E2E/Git. Tạo/cập nhật skill không phải lệnh chạy audit UI. Chi tiết: `docs/rules/frontend.md` mục Rà UI theo màn hình và tab.

**Internal skill naming:** Repo-authored skills use the `tnx-` (ToanNX) prefix. Folder names and frontmatter `name` must match in `.agents/skills/` and `.claude/skills/`. Update invocation commands, links, workflow routing and `scripts/check-workflow-skills.py` when creating or renaming a skill, then verify parity. Preserve upstream skill names and generated `rule-*` skills; do not retain duplicate skills under old names.

**Required documentation/comment/DRY gate:** Vietnamese Google-style Python docstrings and TypeScript JSDoc must match signatures, including private helpers/named handlers, parameters, results, meaningful errors and side effects. Explain non-obvious logic in comments; define shared semantic route/segment/key/config roots once. Run `python scripts/check-code-docs.py --files <source...>` and read the source for quality. Explicit whole-system code reviews inventory all source, including PASS/out-of-diff files, and record checked/unchecked scope; this does not authorize the full test suite. Full rules: `docs/rules/common.md` §4, `backend.md` Docstring Python, `frontend.md` §2.

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Personal site **toannx.com** — monorepo: `backend/` (Django 6 + DRF, PostgreSQL, uv) and `frontend/`
(Next.js 16 App Router, React 19, Tailwind 4, shadcn/ui, TanStack Query, Zustand, next-intl, pnpm).
Docs are written in Vietnamese. Before writing code, read [AGENTS.md](AGENTS.md) (step-by-step recipe for adding a
module on both sides; keep it in sync with this file), [SYSTEM_CONTEXT.md](SYSTEM_CONTEXT.md) (locked-in decisions), and the relevant
`docs/rules/{common,backend,frontend,git}.md`, and [docs/common-catalog.md](docs/common-catalog.md) (every shared
BE/FE piece that already exists). Doc index: [docs/README.md](docs/README.md) — `docs/architecture/`, `docs/guides/`
(setup/ops), `docs/modules/<module>/README.md` (per-module docs), `docs/features/` (one file per feature: permission
scope, permission UI, table actions, admin navigation, public/private attachments, Web Push).

**Next.js 16 has breaking changes vs. training data** — read the relevant guide in
`frontend/node_modules/next/dist/docs/` before writing Next code (see [frontend/AGENTS.md](frontend/AGENTS.md)).
Note `src/proxy.ts` replaces middleware.

**Invoke the complete workflows directly** with `/tnx-start-task`, `/tnx-fix`, or `/tnx-review-code` in Claude Code; in Codex
use `$tnx-start-task`, `$tnx-fix`, or `$tnx-review-code`. Each can infer the active task from the conversation, so copying
`prompt.md` is optional. On every ordinary chat request in this repository: load `.agents/rules/00-core.md`, `01-workflow.md` and
`90-done-checklist.md`; select and read `model_decision` rules from the request's meaning, and read matching `glob`
rules when opening or editing files. Select installed project skills by their `SKILL.md` descriptions and the
router in `01-workflow.md`, then read each selected skill before acting. If a needed skill is absent, install it
into both `.agents/skills/` and `.claude/skills/` and verify its trigger. The user only needs ordinary chat.

## Core rules (mirror of AGENTS.md "Quy tắc cốt lõi")

- **Không bao giờ dùng giờ của trình duyệt**: thời điểm hiện tại lấy từ giờ server; lịch/ngày/giờ nghiệp vụ luôn theo `DEFAULT_TIMEZONE = Asia/Ho_Chi_Minh` (UTC+7), không theo timezone hay đồng hồ thiết bị. Client dùng `getSyncedNow` / `useSystemNow`; giá trị mặc định và ô lịch dùng `getSystemCalendarDate`, datetime gửi API dùng `parseSystemDateTime`. Không dùng `Date.now()`, `new Date()` không đối số hoặc timezone ngầm ở code client. DatePicker được dùng Date làm tọa độ lịch đã quy đổi, không coi Date đó là instant để gửi API. Test phải giữ cùng kết quả khi đổi timezone và làm lệch đồng hồ thiết bị; không sửa kỳ vọng theo giờ máy để làm CI xanh.

- **Keep `AGENTS.md` and `CLAUDE.md` in sync**: when you edit one, update the matching part of the other in the
  same change; the rules in both must agree. If a `docs/rules/` change touches something summarized here, update both.
- **AI rules: `.agents/rules/` is the single source; Claude rule files are generated**: each `.agents/rules/<nn>-<name>.md`
  has frontmatter `trigger` (`always_on` = always loaded, `model_decision` = picked by its `description`, `glob` =
  loaded for files matching `globs`, `manual` = only when called) and summarizes `docs/rules/` (which stays the
  full source and wins on conflict). `python scripts/sync-ai-rules.py` generates `.claude/rules/` (always_on, glob →
  `paths:`), `.claude/skills/rule-<name>/` (model_decision, including `rule-rule-audit`) and
  `.claude/commands/<name>.md` (only rules marked `manual`); the completion checklist is `always_on`;
  never edit generated files. Changing a rule in `docs/rules/` (or the workflow/checklist) means
  updating the matching `.agents/rules/` file, re-running the sync, and updating `CLAUDE.md`, `AGENTS.md`,
  `prompt.md` in the same change; `--check` runs in `scripts/check-all.*` (rule common §4).
- **Project skills**: `tnx-start-task` handles new work, `tnx-fix` handles existing bugs, and `tnx-review-code` runs the
  final review when requested, alongside supporting skills (`tnx-create-plan`, `tnx-review-plan`, `tnx-test`, `tnx-refactor`,
  `tnx-review-security`, `tnx-i18n-audit`, `tnx-permission-audit`, `tnx-db-migration`, `tnx-commit-push`). All
  read relevant source, `docs/` and rules before acting/editing. Project-authored
  skills live in `.agents/skills/` and are linked into `.claude/skills/`; externally installed skills are pinned in
  `skills-lock.json`. Only `.claude/skills/rule-*/` is generated by the rule sync script. Route by
  `.agents/rules/01-workflow.md`; `docs/rules/` takes precedence. After changing project or specialist skills, run
  `python scripts/check-workflow-skills.py` to verify metadata and the Claude copies.
- **No unprompted git actions or commit suggestions** (no branch, commit, push, merge, branch delete, and **no automatic
  commit suggestions** at the end of tasks — including `tnx-create-plan`, `tnx-review-plan`, `tnx-review-code`, `tnx-review-security`,
  `tnx-start-task`, `tnx-fix`, etc.); work on the current branch. Only draft VS Code paste-ready commit `text` blocks under
  `docs/rules/git.md` when explicitly asked (khi được yêu cầu soạn commit), and only stage/commit/push when explicitly invoked
  (`tnx-commit-push`). Never add external AI attribution or trailers such as
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` or `Generated with ...` to any commit message.
- **One unit per file**: one class / component / hook per file, non-exported ones included. Exceptions: an APIView
  file holding `XxxView` + `XxxObjectView`, a model file holding the model + its own field enums, shadcn
  `shares/components/ui/*`, Next special-file exports. Nested classes inside a parent class (`Meta`, enum inside the
  model) are allowed system-wide. Details: rule backend §2.2, rule frontend §2.1.
- **Components and views are grouped by model**: `components/<group>/<name>.tsx` + `components/<group>/hooks/
  use-<name>.ts`, `views/<group>/<name>-view.tsx`; `<group>` = BE model (same name as `services/<group>.service.ts`),
  or a feature (`auth`, `current-user`, `reader`, `dashboard`, `shell`...) for screens without a model. No files at
  the root of `components/`/`views/`, no root `components/hooks/`, no `views/hooks/`, no `shared`/`common` group
  (shared component → the group that uses it most; app-wide → `shares/`). Views only call `usePermission`,
  `useTranslations`, `useEditMode` (rule frontend §2, `tests/unit/module-structure.test.ts`).
- **Regenerate API types with every OpenAPI change**: changing a route, view, serializer, `@extend_schema`,
  `help_text`, error code — **or just the docstring of a view class / HTTP method** (drf-spectacular puts it in the
  OpenAPI description) — means running `pnpm api:types` in the same change and committing
  `frontend/src/shares/types/api-schema.gen.ts`; CI fails on any diff (rule backend §6).
- **Right layer at every entry point**: views, tasks, commands, signals, middleware, authentication, permission
  classes and recorders call services only, never repositories/ORM. Services/repositories a class uses are created in
  `__init__` (`self.<name>_service`); no `XxxService().method()`/`XxxService.method()` inside methods (rule backend §1, §4, §5.2).
- **Reuse commons, keep the catalog current**: look up [docs/common-catalog.md](docs/common-catalog.md) before
  writing code; if it exists use it, if something close exists extend it, never write a second copy. Adding,
  renaming, removing or changing what a common does (`app/core/`, `src/shares/`, shared parts of `system`/`manage-app`)
  means updating the catalog in the same change (rule common §3.3).
- **SVGs live in `public/`, referenced by path**: save as `frontend/public/<group>/<name>.svg` and render with
  `<Image src={ICON_PATHS.google} />` (constant in `shares/lib/asset-paths.ts` or the module's `constants/asset-paths.ts`);
  no `<svg>`/`<path>` in `.tsx`, no inline-SVG wrapper components, no SVG data URIs (rule frontend §3.2).
- **No `toannx` prefix in technical names**: cookie names, localStorage/sessionStorage keys, the variables/constants
  holding those keys, headers, query/cache keys and env vars never use `toannx_`/`toannx-`/`toannx:`/`TOANNX_`
  (`access_token`, `novel_reader_settings`, `READER_SETTINGS_KEY`). The project name only appears in visible content,
  the domain, the DB name and seed data (rule common §3).
- **Secrets the system creates and verifies itself derive from `DJANGO_SECRET_KEY`**: token signing, hashing,
  internal verification codes use `django.core.signing` / `salted_hmac` with a per-purpose salt, never a new secret
  env var. System-wide third-party secrets (OAuth secrets, `CRON_SECRET`, R2 keys, Firebase service account, shared Telegram bot `TELEGRAM_BOT_TOKEN`, AI API key `XKIRO_API_KEY`) keep
  their own env vars; per-user third-party credentials (SePay API token) and personal vault secrets (`VaultItem`) are stored encrypted in
  the DB via `SecretCipher`, never in env; `DJANGO_SECRET_KEY` never leaves the system; never put real secret values
  in `.env.example` (rule common §5).
- **Member permissions are declared on the permission class**: each `XxxPermission` declares
  `MEMBER = (READ, CREATE, ...)`; `module.py` collects `member_permissions=(*XxxPermission.member(), ...)`; never
  strings or `*` patterns; `MEMBER` never contains `manage_all`/`read_private`. "Own records only" comes from lacking
  `manage_all` (rule backend §9, [docs/features/permission-scope.md](docs/features/permission-scope.md)).
- **Three-layer permission UI**: menu hides items without the `read` permission (a module with no items is hidden);
  the View returns `ForbiddenView` without the page permission; detail pages are read-only by default
  (`useEditMode` + `EditModeProvider`, the Edit button adds `?mode=edit`), `read` without `update` cannot edit.
  One FE permission file per BE permission class (rule frontend §3.1).
- **Table action column always shows View / Edit / Delete**: always pass `onView`/`onEdit`/`onDelete`, declare
  missing permissions via `can={{ update, delete }}` so buttons are disabled with a tooltip, never hidden; exceptions
  (sessions, announcements, exchange rates, journal, attachment library) are listed in
  [docs/features/table-actions.md](docs/features/table-actions.md) (rule frontend §3.1).
- **Multi-select and bulk actions**: a table with row Delete must have row selection + bulk delete; a resource
  with a user-toggled boolean flag must have bulk status. BE enables `bulk_delete_enabled` /
  `bulk_update_serializer_class`; FE uses the common `useBulkActions` + `createBooleanBulkStatus`; a table with no
  actions hides the action column (rule backend §9, rule frontend §3.1, `tests/unit/table-conventions.test.ts`).
- **No redundant module label in the sidebar**: a group with a single module shows no uppercase module header
  (rule frontend §4.1).
- **Module menus are grouped into sections**: a module with more than 5 items gives every item a `section`, items of
  one section are contiguous; the collapsed sidebar shows a divider between sections and a "Section › Item" tooltip
  (rule frontend §4.1).
- **Public vs private attachments**: images shown to visitors (avatar, QR logo, public-page images) must be public;
  receipts/invoices/CSV/XLSX/XML must be private; no API ever returns the storage URL of a private file (only
  `/attachments/{id}/content`) (rule common §5.2).
- **Keep `docs/` current in the same change**: model/permission/route/event/webhook changes →
  `docs/modules/<module>/README.md`; changes to how a feature works → `docs/features/<feature>.md`; a new module gets
  `docs/modules/<module>/`; implementation plans go under `docs/plans/<YYYY>/<MM>/<DD>/` by creation date, never directly at the root of `docs/plans/` (rule common §4).
- **Incremental audit tracker (`docs/audit/code-audit-tracker.md`)**: file-modifying skills (`tnx-start-task`, `tnx-fix`,
  `tnx-refactor`, `tnx-test`, `tnx-db-migration`, `tnx-create-plan`, `tnx-review-plan`) record changed dates via
  `uv run --no-project python scripts/audit_tracker.py mark-changed --files ...`; the 4 audit skills (`tnx-review-code`,
  `tnx-review-security`, `tnx-i18n-audit`, `tnx-permission-audit`) query `list-pending --axis <axis>` by default so they only
  check newly modified / `NEEDS_CHECK` files (plus related callers/contracts) and mark them `mark-checked` once
  clean, unless the user explicitly asks for a full-repo audit (rule common §4).
- **Notifications only through `NotificationService.notify`**: events declare `scope`/`audience`/`permission` in
  `ModuleDescriptor.notification_events`; `OWNER` events must pass `recipient`; never send email/Telegram/push
  directly. A request never calls FCM/SMTP/Telegram: `notify` only writes the outbox and kicks QStash after commit
  (cron is the safety net); every external call has a timeout. Batch multi-user notification resolution and outbox
  writes by `NOTIFICATION_BULK_BATCH` (500/batch) instead of unbounded `for user in users:` loops or `IN (...)` queries
  (rule backend §9).
- **Free-tier budget**: Redis (`CacheService`) only speeds things up (PostgreSQL stays the source, Redis down →
  fallback, never 500); cache public data only; visitor requests and cron must not touch Neon while cache/marker is
  valid. Check [docs/architecture/infrastructure.md](docs/architecture/infrastructure.md) before adding work that
  costs DB/Redis/R2/function calls (rule backend §9).
- **Admin URLs carry the module prefix**: `/quan-tri/<module-vi>/...` (en `/admin/<module-en>/...`), e.g.
  `/quan-tri/he-thong/nguoi-dung`, `/quan-tri/truyen/tac-gia`; change only `<M>_PATHNAMES` (internal pathnames and
  `app/` folders stay), and update URLs in E2E specs and docs in the same change (rule frontend §1).
- **Webhooks/callbacks are declared in `ModuleDescriptor`** (`webhooks=`, `callbacks=`) so they show on System →
  Webhook / Callback; changing the endpoint means changing the declaration in the same change. Never hardcode a
  domain: `build_backend_url` (backend URLs), `get_frontend_origin` (FE URLs) (rule backend §8).
- **Env files**: `.env.local` = local + pytest (local PostgreSQL, filesystem storage, no R2 keys, console email),
  `.env` = production (toannx.com / api.toannx.com), `.env.example` = every variable with Vietnamese comments. The
  backend reads only `.env.local` when it exists; `backend/conftest.py` disables R2/Cloudflare/Firebase in tests and
  aborts if the test DB is not local (rule common §5).
- **Every env var is in `.env.example`**: adding, renaming or removing one updates `backend/.env.example` or
  `frontend/.env.example` in the same change, with a Vietnamese comment above each var (what it does, where the
  value comes from, what happens when empty); secrets stay empty; production vars also go in
  `docs/guides/deployment.md` (rule common §5).
- **Check the rules of every file you open**: fix violations in a file you open or edit and list them in the report;
  if the fix spreads to many files or changes the API contract, report first.
- **Only check what you changed**: format/lint/typecheck the edited files and run the related tests only (the
  endpoint's `test_<resource>_<action>_api.py`, the matching Vitest file / E2E spec). Run the whole suite
  (`scripts/check-all.*`, full `pnpm e2e`, `uv run pytest` / `pnpm test` without file arguments) only when the user
  asks, even after touching many files — the full run is too slow (rule common §7).
- **Route the main workflow from ordinary chat**: drafting a plan into `docs/plans/<YYYY>/<MM>/<DD>/` → `tnx-create-plan`;
  reviewing a plan in `docs/plans/<YYYY>/<MM>/<DD>/` → `tnx-review-plan`; new task/feature → `tnx-start-task`; bug/regression/failing test
  → `tnx-fix`; requested final code review → `tnx-review-code`, which fixes confirmed findings and rechecks them. Automated
  FE/BE tests, Playwright visual screenshot fixes and monkey tests → `tnx-test`; contract-preserving cleanup → `tnx-refactor`;
  active security audit, attack simulation and verification doc updates → `tnx-review-security`; vi/en audit →
  `tnx-i18n-audit`; three-layer permission matrix check → `tnx-permission-audit`; safe PostgreSQL migrations → `tnx-db-migration`;
  `tnx-permission-audit`; safe PostgreSQL migrations → `tnx-db-migration`; drafting VS Code commit text when requested →
  soạn commit theo yêu cầu; running full GitHub CI parity checks, staging, committing and pushing on explicit call →
  `tnx-commit-push`.
  Choose one main workflow, then add specialist skills when applicable. Explicit security audit or secure-coding
  request → `security-best-practices`;
  Django performance review → `django-perf-review`; measured page speed/Core Web Vitals audit → `web-perf`;
  writing FE unit tests → `vitest`; writing E2E specs →
  `playwright-best-practices`; opening the real UI → `playwright-cli`. For auth, permissions, webhooks, external
  URLs or private files, check trust boundaries and related denial tests. For hot paths, measure queries,
  requests and cache behavior before claiming a performance gain. External skills never override `docs/rules/`
  or authorize a full test run without a user request.
- **Verify changed UI**: use `ui-ux` for design analysis, `web-design-guidelines` for accessibility/UX review,
  and `vercel-react-best-practices` when writing or reviewing React/Next.js; add or update relevant tests.
  Use `playwright-cli` to open the real UI, capture and review screenshots, and check responsive layouts, states, interaction, console
  and network. Report what could not be verified; never run the full E2E suite without a request.
- **Run Backend tests on local PostgreSQL**: when running backend tests (`pytest`), `DATABASE_URL` must point to local
  PostgreSQL (`postgresql://postgres:123456@localhost:5432/toannx?sslmode=prefer`, user `postgres`, pass `123456`),
  never cloud/server DB (Neon) to avoid slowness and timeouts; always use `--reuse-db` (`uv run pytest --reuse-db ...`).
- Stay in scope, no new dependencies without approval, docstrings/comments in Vietnamese. Task prompt template:
  [prompt.md](prompt.md).
- **Reply to the user in Vietnamese (with diacritics) in every message**: progress updates, questions, errors and
  the final report, even if a skill is written in English. Keep filenames, code, API names and commands unchanged;
  if something could not be
  verified in the real UI, say so.
- **Colors and dialogs**: every semantic color class needs a `--color-<name>` token in `globals.css`
  (`tests/unit/theme-tokens.test.ts`); prefer the Tailwind scale over arbitrary values; with `DialogContent p-0`,
  `DialogFooter` gets `mx-0 mb-0`; tabbed dialogs have a fixed height and only the body scrolls (rule frontend
  §3.1.1, §4.0). Form/page with main Tabs (`PageForm`, `PortalProfile`...): persist active tab in URL query param `?tab=...` via `useTabState` (`window.history.replaceState`). Tables/lists/filters: must persist all pagination (`page`, `pageSize`), search, ordering, filter keys, and date/year ranges in URL query params via `useTableState` or `window.history.replaceState` (F5 preserves state). Public slugs (`Page`, `ShortLink`) preserve case like `ToanToChill` (`preserveCase: true`).
- **Request cancellation**: pass React Query's `signal` to `apiClient`, never abort `fetch` yourself (rule frontend §5).
- **No raw composite dotted identifiers or hardcoded auth codes**: Backend `@rate_limit`, `action_rate_limits`, and `settings.RATE_LIMITS` must use `StrEnum` (`CoreRateLimitKey` or `<Module>RateLimitKey` in `constants/<m>_rate_limit_key.py`), composing `.` segments from `ModuleCode.<M>`, group constants (`_CRON = "cron"`, …), and `RateLimitAction.*` (`test_module_conventions.py`). Frontend `permissions/*-permission.ts` must compose permissions with `<M>_SCOPE` (from `constants/query-keys.ts`), `createResourcePermissions`, and `PERMISSION_ACTION`; never hardcode permission strings, raw `queryKey` arrays, or auth error codes in components/hooks (`code-conventions.test.ts`).
- **Auto-persist user-stated rules**: whenever the user states a new convention, constraint, or practice in chat that is not yet in `docs/rules/`, automatically update `docs/rules/`, `.agents/rules/`, `AGENTS.md`, `CLAUDE.md`, `prompt.md` (and convention tests if automatable) in the same task and run `python scripts/sync-ai-rules.py` (`--check`) so it never needs to be repeated.
- **Assistant tools learn from the model, rules enforced in code**: tool parameter descriptions/enums/limits are generated from model metadata (`AssistantToolSpecBuilder` + `ASSISTANT_TOOL_MODELS`, `test_assistant_tool_specs.py`); options the user must decide when creating (notify-before, recurrence, link redirect mode, password, billing cycle, warranty...) are declared only by field name in `ASSISTANT_ASK_FIELDS` so the shared draft engine (`AssistantDraftService`) asks with choice buttons — no per-tool functions/specs, no reliance on prompt instructions; URLs/figures in replies come from server data (`AssistantResultCardBuilder`, `AssistantReplyGuard`) (rule backend §9).
- **Client Portal hides Admin-only operational resources (even for Admin users)**: system resources/templates meant for Admin operations or auth flows (such as `EmailTemplate` categories `AUTH` — email verification, password reset, invitations — and `NOTIFICATION`) must never appear in Client Portal, even when the logged-in user has Admin/`manage_all` permissions; Portal APIs and UI must return/filter only the user's `PERSONAL` items plus Portal-allowed shared templates (`FEEDBACK_THANKS`, `CUSTOM`).
- **Assistant is personal-only, with a RAG knowledge base**: the Assistant only acts on the chatting user's personal Client Portal data even for superuser/`manage_all`; admin requests (user accounts, roles, permissions, settings, logs, webhooks, other users' data) are refused in code by `AssistantScopeGuard` before any LLM/tool call, and every tool filters by owner (`test_assistant_superuser_personal_scope.py`, `test_assistant_scope_guard.py`). New/changed Client Portal features update `backend/app/workspace/knowledge/client_portal/*.md` (knowledge reloads after every `migrate` via `post_migrate`; for `.md`-only edits run `sync_assistant_knowledge`). Portal data without a dedicated tool is declared as one row in `assistant_record_resources.py` so the generic `list_my_records`/`update_my_record` tools handle it (API validate serializer, owner filter); deletion adds it to `DELETE_RESOURCE_PERMISSION_MAP`; shared catalogs (page paths) are created only with the RBAC create permission. Create/update tools always return a Portal view link and the conversation remembers just-touched records (`assistant_record_links.py`) so follow-ups use `update_*` with that ID, never delete+recreate. Assistant chat quick-reply chips/inputs are the only exception to the `h-10` control height (rule backend §9, frontend §3.1).
- **Full `ADMIN` authority & single shared ENV Telegram bot**: `ADMIN` (`is_superuser` / `manage_all`) always has full read/write/delete authority over every user's data across the system including personal `workspace` records (only system safety guards like `is_not_self` / `ACCOUNT_LAST_SUPERUSER` remain). The entire system uses **one shared Telegram bot** configured via ENV (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME` shown in UI via `TelegramBotService`), never per-user bot tokens in DB; destination groups/chats are configured per user. AI endpoints/keys stay in ENV; the catalog, primary model and ordered **fallback list** come only from private DB Setting `workspace_ai_models`, selected by Admin and checked for availability/tools/tier at runtime; never use ENV model/fallback names. Public/custom pages (`/p/[slug]`) follow system Light/Dark tokens. `scripts/dev.bat` frees ports `8001`/`3001`, installs deps (`uv sync`, `pnpm install`), and stops both servers together.
- **A read-only ViewSet that opens `post` for bulk** declares `"create": DENY`; deleting a model without
  `deleted_at` uses `hard_delete` with a reason; short unique text fields use a conditional `UniqueConstraint`
  (rule backend §9).
- **Single-row bulk action bar**: `TableBulkBar` and any multi-select bulk bar must stay on a single row (`min-h-12 w-full flex items-center justify-between gap-3 rounded-xl border px-3.5 py-1.5`), never wrap in a `<Card>` or flex-col container that causes a 2-tier centered layout; left has count badge + divider + Deselect, right has action buttons.
- **Standard Next.js components and shadcn primitives**: always use `<Image />` from `next/image` (never raw `<img>`), `<Link />` from `@/i18n/navigation` or `<Button asChild><Link href="...">...</Link></Button>` (including external URLs with `href={url as never}`; `next/link` is allowed only outside `[locale]` such as `app/not-found.tsx`; never raw `<a>`), shared constants (locale, timezone, currency, pagination, toast IDs) from `shares/constants/` and `shares/lib/number-format.ts` (`tests/unit/code-conventions.test.ts`), and all primitives (`Button`, `Checkbox`, `Label`, `Input`, `Dialog`, `Card`...) from `@/shares/components/ui/*`. Raw HTML interactive tags (`<img>`, `<a>`, `<button>`, `<input>`, `<select>`, `<textarea>`) are strictly forbidden; **all tooltips must use `AppTooltip` / shadcn `Tooltip` (never raw HTML `title=` on DOM tags or UI primitives)** (`code-conventions.test.ts`).
- **User and timestamp display format**: creators, owners, actors and users across tables, filters, journals, attachments, menus and profiles always render as **`fullname (username)`** (e.g. `Nguyễn Xuân Toàn (toannx)`), or **`username`** only when `fullname` is empty, via `formatUserDisplayName` / `formatOwnerDisplayName` (`shares/lib/user-display.ts`). Record timestamps (`Updated`, `Created`, journals, activity, files, sessions, chat…) always render **`dd/MM/yyyy HH:mm:ss (<relativeTime>)`** via `<TimestampText />` (`shares/components/common/timestamp-text.tsx`) or `formatDateTimeWithRelative` (`shares/lib/date-time-format.ts`); date-only columns render **`dd/MM/yyyy`** via `formatExplicitDate` (`code-conventions.test.ts`, rule frontend §3.1).
- **Change history tab (`JournalTracker`) & persistent Back button on tabbed forms**: every backend model using `JournalTracker` (`history_enabled = True`) that has a detail/edit page (`[id]/page.tsx`, both Admin and Client Portal) **must** render a **`Lịch sử thay đổi`** tab (`?tab=history` via `RecordDetailTabs`, or a sibling `"history"` tab inside multi-tab forms like `PageForm`) backed by shared `RecordHistoryView` → `RecordHistory` → `ActivityTimeline` (action filters, `"Xem hoạt động cũ hơn"` pagination, `+`/`-` list-diff badges, and mapped field/enum translations in `journal-field-prefixes.ts` and `journal-value-prefixes.ts`). Tabbed detail pages **must** pass `backHref` to `<FormPage>` and use `<FormBackButton />` inside `<FormActions>` (or place `<FormActions>` outside `</Tabs>`) so `Quay lại` stays visible across tab switches (rule frontend §3.1, `form-page-header.test.tsx`).
- **100% Client-Side Data Fetching (no hidden SSR fetch)**: every page (including public pages like short link `/s/[slug]`, custom pages `/p/[slug]`) must fetch data on the client side via React Query (`useQuery`) + `service` + `apiClient`. Never use Server Components to fetch backend data secretly (`serverApiGet`/`backendFetch`/server-side `fetch`) to render pages; `page.tsx` only passes route params and renders the View. Every API request must be clearly visible in the browser's DevTools Network tab for easy debugging, while preventing server-to-server WAF/Cloudflare edge blocks between serverless functions (rule frontend §1, §5).
- **Run `graphify update .` only after a large change** (module added/removed/merged, folder restructure, ~10+ files
  moved/renamed, architectural refactor) **or when the graph is stale** (`graphify-out/graph.json` older than 7 days,
  or `graphify query` returns files/symbols that no longer exist). Skip it for small edits.

- **Lịch âm/dương nội bộ và API ngoài**: lịch Việt Nam UTC+7 qua `LunarCalendarService` dùng `lunar-vn`, không tự viết công thức thiên văn và không gọi API lịch bên ngoài; giới hạn nhập khớp thư viện. Lặp tính cả tháng thường và tháng nhuận cùng số; ngày 30 mặc định nhắc cuối tháng nếu chỉ có 29 ngày, giữ ngày gốc. Thêm/đổi/xóa điểm gọi ngoài (kể cả SDK/ảnh/script/iframe) cập nhật `docs/architecture/external-api-inventory.md`, không ghi bí mật.
- **Shortcut danh mục gọn, dùng chung**: một icon `+` mở một màn danh sách duy nhất; thêm ở đầu danh sách; bấm Sửa thì form xuất hiện ngay tại dòng đó, hai icon bút/thùng rác đổi thành ✓ Lưu và × Hủy bên phải. Dòng đang sửa có nền/viền nhận diện, không đổ dữ liệu lên form thêm và không lặp nút lưu ở footer. Chỉ một dòng sửa tại một thời điểm; Enter gửi form, Escape hủy nháp tại dòng (không đóng popup), không tự lưu khi blur. Lỗi giữ nháp và hiện ngay tại dòng; đang lưu khóa thao tác gửi/hủy nhưng giữ focus ô nhập. Lưu thành công hoặc hủy trả dòng về chế độ xem và focus về nút Sửa của dòng; popup vẫn mở. Chỉ field cơ bản, ô nhập và nút cùng một hàng khi đủ chỗ; không hiện nhóm nghiệp vụ nền, checkbox cho phép hoặc trường phạm vi. Danh mục dùng chung toàn hệ thống: ai có quyền Thêm/Sửa/Xóa tương ứng thì thao tác, kể cả mục mặc định; không giới hạn theo người tạo. Không thêm cơ chế cá nhân/hệ thống cho shortcode. Dữ liệu nghiệp vụ Portal (nhắc việc, tài sản, thu nhập, hóa đơn…) vẫn giữ phạm vi riêng. Khi lưu không disable ô đang gõ làm mất focus; sau thêm focus về ô tên; chọn Sửa focus vào ô tên của chính dòng.

## Commands

Backend (run from `backend/`; needs PostgreSQL and `backend/.env` — tests never use SQLite):
```bash
uv sync
uv run python manage.py runserver 8001
uv run python manage.py migrate            # also syncs permissions/system roles (post_migrate)
uv run python manage.py sync_iam           # re-sync permissions/roles manually
uv run python manage.py seed_local         # local only (DEBUG): sync_iam + superuser toannx / nxtoan2k4@gmail.com
uv run pytest --reuse-db -q                           # all tests, only when requested (local test DB)
uv run pytest --reuse-db app/system/tests/test_currency_bulk_update_api.py   # related endpoint test file
uv run ruff format --check . && uv run ruff check . && uv run mypy .
uv run python manage.py spectacular --validate --fail-on-warn     # OpenAPI must be warning-free
```

Frontend (run from `frontend/`):
```bash
pnpm dev -p 3001                           # http://localhost:3001 → /vi (backend 8001)
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build
pnpm test tests/unit/<file>.test.ts        # single Vitest file
pnpm e2e                                   # Playwright; own DB toannx_e2e (prepare_e2e), backend 8001 + frontend 3001 (.next-e2e)
pnpm api:types                             # regenerate src/shares/types/api-schema.gen.ts from OpenAPI (CI fails if stale)
pnpm e2e tests/e2e/auth.spec.ts            # single spec
```

AI rules: `python scripts/sync-ai-rules.py` (regenerate `.claude/` from `.agents/rules/`), `--check` to verify.

Whole repo (only when the user asks): `./scripts/check-all.sh` (or `pwsh scripts/check-all.ps1`) — AI-rule sync check → format →
lint/type → backend tests → frontend lint/typecheck/unit/build; E2E runs separately. On Windows, `scripts\dev.bat` migrates and starts both servers.

## Architecture

Topology: browser only talks to `toannx.com`; Next rewrites `/api/v1/*` to Django (`api.toannx.com`). Cookies are
host-only, no CORS in production. Auth = access JWT (10 min, cookie `access_token`, tied to a session `sid`) +
rotating refresh token stored as HMAC; every request checks the session is still live. Django CSRF
(`csrftoken` cookie + `X-CSRFToken`) on all state-changing cookie requests.

### Backend layering — `url → view → service → repository → ORM`
- **One class per file**, snake_case file named after the class — no serializers inside views (rule backend §2.2).
  Exceptions: an APIView file `<resource>_view.py` holds exactly `XxxView` + `XxxObjectView`; a model file
  `models/<model>.py` may hold the model plus its own field enums. Nested classes (`Meta`, `class Status(TextChoices)`
  inside the model) are allowed everywhere; enums shared across models go in `constants/`.
- **Every entry point calls services only**: views, tasks, management commands, signals, middleware,
  authentication/permission classes, recorders never touch repositories/ORM. Every service/repository a class uses is
  created in `__init__` (`self.<name>_service`) — no `XxxService().method()` or static `XxxService.method()` calls inside
  methods (e.g. `AuthCookieService` too).
  `app/core/` holds base classes and is not a Django app.
- Views never touch repositories/ORM; services hold business rules and get dependencies via constructor;
  repositories (subclass `CoreRepository`) are the only DB layer and set audit fields (`created_by`/`updated_by`/
  `deleted_by`) — `Model.save()`, `QuerySet.update()` and `bulk_update()` do not.
  Delete is soft by default (`delete`/`delete_where`; base `get_queryset` hides soft-deleted rows); hard delete
  only when truly needed, via explicit `hard_delete`/`hard_delete_where`.
- Only two view bases: `CoreApiView` (non-CRUD, `@require_permission` per method) and `CoreModelViewSet`
  (CRUD + opt-in `bulk-update`/`bulk-delete`/`history` actions, `action_permissions` default DENY). Defaults come from
  settings (`IsActiveAuthenticated` + `HasIamPermission`, `BucketThrottle` + `RATE_LIMITS`); public or login-only
  views override `permission_classes` per the table in `core_api_view.py` — never add new base view classes.
  Services subclass `CoreCrudService` and declare `owner_field`/`manage_all_permission`/`owner_quota_setting`.
  Models get change history by inheriting `JournalTracker` before `CoreModel`. Soft delete appends
  `_deleted_<ms>` to unique text fields. Every route is called by `core/tests/test_endpoint_access.py`
  (anonymous 401, no permission 403); public/login-only views must be listed there. Lists paginate only when
  `page`/`page_size` is sent. Input via `@validate_request` + `serializers/validates/`; output via `serializers/responses/`.
- Responses use a fixed envelope (`{success, data, meta}` / `{success:false, error:{code,...}}`) with stable
  error codes (core `ErrorCode` + per-module `constants/<m>_error_code.py`); the frontend translates by code.
- **Module registry**: each app in `app/` subclasses `CoreModuleConfig` (label = module code) and exposes a
  `ModuleDescriptor` in `module.py` (permissions, `member_permissions` — required, `*XxxPermission.member()` of the
  `<MODULE>_MEMBER` role, no `manage_all` — dependencies, `cleanup_tasks`, `notification_events`, `webhooks`, `callbacks`);
  registration is automatic. Predefined roles per module: `_MANAGER`, `_VIEWER`, `_MEMBER` (own records only). Installed modules are
  always on: there is no module table, runtime enable/disable or icon on the backend. How modules are shown
  (groups, icons, order) is declared statically in the FE `manage-app` module.
- Permissions source of truth is the IAM tables (`system_role`, `system_permission`, ...), not Django groups/`PermissionsMixin`.
  Superuser bypasses permission checks; `is_staff` only gates the FE admin shell and is never checked by the API.

### Frontend layering — `page → View → component(+own hook) → module hook (React Query) → service → apiClient`
- No repository layer on the FE. Services are split **one file per backend model** (`system/services/role.service.ts`
  ↔ `system/services/role_service.py`); never one merged `<module>.service.ts`. CRUD comes from `createCrudService`,
  keys from `createResourceKeys`, writes via `useResourceMutation`, lists via `useListQuery`.
- **One component per `.tsx`, one hook per `use-*.ts`, one class per file** — private sub-components and hooks
  included; no hooks inside `.tsx`; context split into `-context.ts` / `-provider.tsx` / `use-*.ts`. Only
  shadcn `ui/*` and Next special-file exports are exempt (rule frontend §2.1).
- `app/**/page.tsx` and `layout.tsx` only declare metadata (`createPageMetadata` from `shares/lib/seo.ts`), await
  params and render a module View/Layout — no hooks, state or UI markup. Views only compose components and check
  permissions (`usePermission`/`PermissionGate`); data fetching, loading and error states live in components + hooks.
- Feature code lives in `src/modules/<module>/{views,components,hooks,services,constants,schemas,types,messages}`
  plus `navigation.ts`; `components/` and `views/` are split into one folder per model (`components/user/`,
  `views/user/`). Each module owns `constants/{routes,api-endpoints,query-keys}.ts` (`<M>_ROUTES`,
  `<M>_PATHNAMES`, `<M>_API_ENDPOINTS`, `<m>Keys`); nothing of that lives in `shares/`. The only shared API paths are
  `shares/lib/api/session-paths.ts`, used by `apiClient` itself for CSRF/refresh.
- UI standards (rule frontend §3.1): every control is 40px (`h-10`, `rounded-xl`); every select is `SelectField`
  (auto-searchable from 8 options); every table filter is a multi-select `FilterSelect` (backend filters accept
  comma-separated values via `app/core/filters/*`); every table is `DataTable` (one card per row below `md`,
  pagination via its `pagination` prop → `DataPagination`, extra row actions via `rowActions`, status toggles via
  `TableStatusSwitch` only); create/edit/detail share ONE form component per resource (`UserForm`, `RoleForm`)
  built with `FormPage` (sticky header card, no back arrow — pass `backHref` on tabbed detail pages so right-side `[...secondary] [Quay lại] [Sửa/Lưu/Tạo]` stays visible across tabs; `Hủy` only inside dialogs) + `RecordDetailTabs` (`?tab=history` via `RecordHistoryView` → `ActivityTimeline` for every `JournalTracker` model) + `FormLayout` + `FormSection` + `FormActions` (`<FormBackButton />`)
  (buttons portal into the sticky page header; submit via `FormSubmitButton`; required fields use
  `FormField required` → red `*`), never dialogs;
  relations (roles, permissions) are picked with checkboxes and synced on Save via `useSync…`; any
  list of selectable items (roles, permissions, flags) renders through `ChoiceList` / `ChoiceGroups`; other modules plug into a form through an `extensions` slot + `useFormExtension`;
  missing shared UI goes into a new `shares/components/common/<name>/` folder; no intro/policy sentences under titles.
  Record load errors use `QueryErrorState` (404 → "not found" + back link, no retry). FE types must match
  OpenAPI field sets (`tests/unit/api-contract.test.ts`, `ApiModel<"…Response">`).
  Rich text is Tiptap JSON only: `TiptapEditor` to edit, `TiptapContent` to render; modules add editor inserts
  through the `editorPlugins` slot (`useTiptapInsertItem`). Inline create of a related resource uses `FormDialog`
  around that resource's single form.
- `src/shares/` holds only module-agnostic code and must not import modules. Admin shell (`AdminShell`, sidebar,
  launcher, `admin-navigation.ts`) lives in `modules/manage-app`; public pages, header and 404 in `modules/home`.
- `apiClient` (`src/shares/lib/api/`) converts camelCase ⇄ snake_case, attaches CSRF/request id, does single-flight
  refresh on 401 and one CSRF retry on 403 `AUTH_CSRF_FAILED`.
- i18n: `vi` default, `en`; URLs are translated (`/vi/quan-tri` ↔ `/en/admin`); `src/i18n/routing.ts` merges every
  module's `<M>_PATHNAMES`.
  New message namespaces must be registered in `src/i18n/messages.ts` and `src/global.d.ts`.
- Admin navigation: each module's `navigation.ts` exports an `AdminModuleNavigation` registered in
  `ADMIN_MODULE_NAVIGATION` (`modules/manage-app/constants/admin-navigation.ts`), keyed by backend module code;
  each module declares its own `group` and lucide `icon`. `tests/unit/module-registry.test.ts` fails if a module is
  not registered everywhere.

## Git

**Agents never create branches, commit, push, merge, delete branches, or auto-suggest commits after tasks unless
explicitly asked** — work on the current branch. Only draft paste-ready commit `text` blocks (subject, blank line,
descriptive body) when explicitly requested (khi được yêu cầu soạn commit), and only run real commit + push when invoked
(`tnx-commit-push`). Never include `Co-Authored-By:` or external AI attribution lines in any commit message, and never
return a `git commit` command in place of soạn commit theo yêu cầu text. When the user asks for Git actions: branches from
`develop` as `feat|fix|ref|docs|test|chore/...-<short-name>` (lowercase ASCII). Commits:
`<type>(<scope>): <imperative english, lowercase, no period, ≤72 chars>`, types include `ref` (refactor); scopes are
module names with hyphens (`utilities`, `manage-app`) or `core`/`shares`/`i18n`/`backend`/`frontend`/`repo`.
Hooks in `.githooks` enforce this (`git config core.hooksPath .githooks`). See [docs/rules/git.md](docs/rules/git.md).

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

`graphify` (PyPI `graphifyy`) is installed per-project as a backend dev dependency (`uv sync` in `backend/`), not
globally. If `backend/.venv/Scripts` is not on PATH, run it as `uv run --project backend graphify <command>` from the
repo root.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- Run `graphify update .` (AST-only, no API cost) only after a large change or when the graph is stale — see
  "Core rules" above; small edits do not need it.
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.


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
