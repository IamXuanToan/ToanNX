---
trigger: always_on
description: Quy tắc cốt lõi của toannx.com, áp dụng cho mọi việc trong repo.
---

# Quy tắc cốt lõi — toannx.com

- **Không bao giờ dùng giờ của trình duyệt**: thời điểm hiện tại lấy từ giờ server; lịch/ngày/giờ nghiệp vụ luôn theo `DEFAULT_TIMEZONE = Asia/Ho_Chi_Minh` (UTC+7), không theo timezone hay đồng hồ thiết bị. Client dùng `getSyncedNow` / `useSystemNow`; giá trị mặc định và ô lịch dùng `getSystemCalendarDate`, datetime gửi API dùng `parseSystemDateTime`. Không dùng `Date.now()`, `new Date()` không đối số hoặc timezone ngầm ở code client. DatePicker được dùng Date làm tọa độ lịch đã quy đổi, không coi Date đó là instant để gửi API. Test phải giữ cùng kết quả khi đổi timezone và làm lệch đồng hồ thiết bị; không sửa kỳ vọng theo giờ máy để làm CI xanh.


- **Docstring/comment/DRY**: Python Google-style và JSDoc phải khớp signature, gồm cả helper private; đủ Args/@param, Returns/@returns/Yields và lỗi có ý nghĩa. Comment giải thích logic khó; route/segment/key cùng vai trò khai gốc một lần. Xem `docs/rules/common.md` §4, `backend.md` mục Docstring Python, `frontend.md` §2. Review kiểm chất lượng, không chỉ sự có mặt của comment.

Rule AI là bản tóm tắt để làm đúng ngay từ đầu. Chi tiết và ngoại lệ nằm ở `docs/rules/` (`common.md`,
`backend.md`, `frontend.md`, `git.md`); khi lệch nhau thì **`docs/rules/` thắng**.

## Dự án

- Monorepo `backend/` (Django 6 + DRF, PostgreSQL/Neon, uv) và `frontend/` (Next.js 16 App Router, React 19,
  Tailwind 4, shadcn/ui, TanStack Query, next-intl, pnpm). Module: `system`, `utilities`, `novel`, `finance`;
  FE thêm `manage-app`, `home`.
- Hạ tầng đều là gói free: Vercel (FE + BE), Neon, Upstash Redis + QStash, Cloudflare R2, Firebase FCM
  (`docs/architecture/infrastructure.md`).
- Next.js 16 khác dữ liệu huấn luyện: đọc `frontend/node_modules/next/dist/docs/` trước khi viết code Next
  (`src/proxy.ts` thay middleware).

## Luôn làm

- **Mọi phản hồi gửi người dùng phải bằng tiếng Việt có dấu**: cập nhật giữa chừng, câu hỏi, giải thích, báo cáo
  cuối và thông báo lỗi; áp dụng cả khi skill hoặc nguồn tham khảo viết tiếng Anh. Giữ nguyên tên file, mã,
  tên API và lệnh CLI. Docstring, comment, tài liệu cũng tiếng Việt.
- **Đọc trước khi code**: `docs/common-catalog.md` (common đã có), `docs/modules/<module>/README.md`,
  `docs/features/*.md` liên quan, rule tương ứng. Có `graphify-out/graph.json` thì chạy `graphify query "<câu hỏi>"`
  trước khi grep/đọc file.
- **Dùng lại common**: đã có thì dùng, gần giống thì mở rộng, không viết bản thứ hai. Thêm/đổi common thì cập nhật
  `docs/common-catalog.md` cùng lần.
- **Một file một đơn vị** (một class / component / hook). Ngoại lệ: APIView `XxxView` + `XxxObjectView`; file
  model + enum của nó; shadcn `shares/components/ui/*`; export đặc biệt của Next. Class lồng (`Meta`) được phép.
- **Cập nhật tài liệu cùng lần sửa** (model, quyền, route, sự kiện, webhook → `docs/modules/<m>/README.md`; cách
  chức năng chạy → `docs/features/`). Tài liệu lệch code = việc chưa xong.
- **Tự động lưu rule mới khi người dùng đặt quy tắc**: khi người dùng trong chat nêu rule/ràng buộc chưa có trong
  `docs/rules/` (hoặc yêu cầu ghi nhận cho các lần sau), AI tự động cập nhật ngay vào `docs/rules/`, `.agents/rules/`,
  `AGENTS.md`, `CLAUDE.md`, `prompt.md`, kèm test quy ước nếu tự động kiểm được, và chạy `python scripts/sync-ai-rules.py`
  trong cùng lần làm việc.
- **Mở file nào thì kiểm rule file đó và sửa luôn**; sửa kéo theo đổi contract API/migration hoặc lan ≥ 10 file thì
  báo trước.
  Trong review code: tự sửa lỗi đơn giản, cục bộ và ít rủi ro; lỗi phức tạp ghi finding/hướng sửa, không sửa lan.
- Báo rõ phần **chưa kiểm được trên giao diện thật**; không tuyên bố xong khi chưa chạy kiểm tra.

- Lịch âm/dương Việt Nam UTC+7 dùng `lunar-vn` qua `LunarCalendarService`, chạy nội bộ; không tự tính thiên văn/gọi API lịch ngoài. Lặp tính cả tháng thường/nhuận cùng số; ngày 30 mặc định nhắc cuối tháng nếu chỉ có 29 ngày, giữ ngày gốc. Phạm vi nhập khớp thư viện.
- Điểm gọi dịch vụ ngoài mới/đổi/xóa (HTTP, SDK, ảnh/script/iframe) phải cập nhật `docs/architecture/external-api-inventory.md` cùng lần, không ghi bí mật; phân biệt API nội bộ và dịch vụ DB/Redis/SMTP.

## Không bao giờ

- **Không tự thao tác Git và không tự gợi ý commit** (branch, commit, push, merge, xóa nhánh, và không tự chèn nội
  dung commit cuối các task `tnx-create-plan`, `tnx-review-plan`, `tnx-review-code`, `tnx-review-security`, `tnx-start-task`, `tnx-fix`...)
  khi chưa được yêu cầu rõ. Chỉ soạn gợi ý commit trong khối `text` dán VS Code khi được yêu cầu, và
  chỉ stage/commit/push khi người dùng gọi (`tnx-commit-push`).
- Không bao giờ thêm nguồn hoặc chữ ký AI bên ngoài vào commit (như `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
  hay `Generated with ...`).
- Không thêm dependency, module, tính năng ngoài phạm vi khi chưa được duyệt.
- **Không chạy toàn bộ test** (`scripts/check-all.*`, `pnpm e2e` đầy đủ, `uv run pytest`/`pnpm test` không chỉ
  file) khi chưa được yêu cầu. Chỉ chạy kiểm tra của file đã sửa và test liên quan.
- Không chạy test backend trên DB cloud: `DATABASE_URL` phải là PostgreSQL local
  (`postgresql://postgres:123456@localhost:5432/toannx?sslmode=prefer`), luôn `--reuse-db`.
- Không in giá trị bí mật (`.env`, token, khóa) ra màn hình hay log.
- Không dùng tiền tố `toannx` trong tên kỹ thuật (cookie, storage key, header, query/cache key, env var).
- Không tắt lint/typecheck, không bỏ test, không giải pháp tạm để che lỗi.
