---
paths:
  - "frontend/src/**/*.tsx"
  - "frontend/src/app/globals.css"
  - "frontend/public/**"
---

<!-- Sinh tự động từ .agents/rules/21-frontend-ui.md bằng scripts/sync-ai-rules.py. Không sửa tay. -->

# Giao diện (shadcn/ui + Tailwind 4)

Chi tiết: `docs/rules/frontend.md` §3.1, §3.2, §4; `docs/features/permission-ui.md`, `table-actions.md`,
`admin-navigation.md`. Việc UI/UX: dùng skill `ui-ux` trước khi làm; dùng `web-design-guidelines` để review
accessibility/UX trên file đã sửa, rồi `playwright-cli` để kiểm UI thật. Khi viết React/Next.js, tham khảo
`vercel-react-best-practices` về hiệu năng. Skill không được ghi đè rule của repo.

## Primitive và layout

- Primitive lấy từ `@/shares/components/ui/*` (thiếu thì `pnpm dlx shadcn@latest add <tên>`); không `<button>`,
  `<input>`, `<select>`, `<a>`, `<img>` trần. Link dùng `Link` (`@/i18n/navigation`), ảnh dùng `<Image />`.
- **Tooltip bắt buộc dùng `AppTooltip` / shadcn `Tooltip`, cấm `title=` HTML thô** trên thẻ DOM (`div`/`span`/`p`/`button`...) hay primitive (`Button`, `Badge`, `Link`, `Image`...; nút disabled cần lý do thì bọc `<span className="inline-flex">`); ngoại lệ chỉ cho `<iframe title=...>` và prop `title` của component cấu trúc (`PageHeader`, `FormPage`, `FormSection`, `ConfirmDialog`...; kiểm bởi `tests/unit/code-conventions.test.ts`).
- Mọi control cao 40px (`h-10`, `rounded-xl`); ô chọn là `SelectField`; bộ lọc bảng là `FilterSelect` nhiều lựa chọn.
  Ngoại lệ duy nhất: chip/ô nhập trả lời nhanh và nút thẻ kết quả trong khung chat Trợ lý AI (`h-7`/`h-8`, bo tròn).
- Chỉ Tailwind utility + `cn()`; không `style={{}}` tĩnh; mobile-first, 375px không cuộn ngang; dark mode qua token.
  Mọi trang công khai/custom page (`/p/[slug]`, `/s/[slug]`, donate, sản phẩm) cũng phải chuẩn Light/Dark theo token hệ thống.
- **Màu**: class màu ngữ nghĩa phải có token `--color-<tên>` trong `globals.css` (`theme-tokens.test.ts`); ưu tiên thang
  Tailwind (`h-4.5`) thay giá trị tùy ý; không hex/`bg-blue-500` cho màu thương hiệu.
- **SVG** đặt trong `public/<nhóm>/<tên>.svg`, gọi qua hằng (`ICON_PATHS`) + `<Image />`; cấm `<svg>`/`<path>` nội
  tuyến và data URI SVG. Icon đơn sắc dùng `lucide-react`.

## Bảng, form, dialog

- Bảng là `DataTable`. Cột Thao tác **luôn** có Xem/Sửa/Xóa: truyền đủ `onView`/`onEdit`/`onDelete`, thiếu quyền khai
  `can={{ update, delete }}` (nút mờ + tooltip). Cấm `onEdit={canUpdate ? fn : undefined}`. Ngoại lệ ghi ở
  `docs/features/table-actions.md`.
- Có Xóa từng dòng → có chọn nhiều + Xóa hàng loạt; cờ boolean → `bulkStatus` (`createBooleanBulkStatus`); dùng
  `useBulkActions`. `TableBulkBar` luôn một dòng, không bọc `Card`.
- Tạo/sửa/xem dùng **một** form (`FormPage` + `FormLayout` + `FormSection` + `FormActions`), không dialog; trường
  bắt buộc `FormField required`. Danh sách chọn dùng `ChoiceList`/`ChoiceGroups`.
- **Nút Quay lại trên header (Admin & Client)**: mọi trang Tạo / Xem / Sửa / trang con (cả `FormPage` lẫn `PageHeader` như Nhật ký, Yêu thích, Lịch sử đọc) thống nhất tên **`Quay lại`** và đặt ở cụm phải **luôn đứng bên trái nút chính** (`[...phụ] [Quay lại] [Sửa]`, `[...phụ] [Quay lại] [Lưu]`, `[Quay lại] [Tạo]` — không nhảy vị trí khi bấm Sửa, không `disabled` lên `<Link>` Quay lại); `Hủy` chỉ dùng trong popup/dialog (`ConfirmDialog`, `FormDialog`, nhánh `onCancel`). Trang chi tiết có tab (`RecordDetailTabs`, `PageForm`…) **bắt buộc** truyền `backHref` lên `<FormPage>` + dùng `<FormBackButton />` trong `<FormActions>` (hoặc đặt `<FormActions>` ngoài `</Tabs>`) để không bị mất nút `Quay lại` khi đổi tab.
- Dialog `DialogContent p-0` thì `DialogFooter` thêm `mx-0 mb-0`; dialog có tab cao cố định, chỉ thân cuộn; nút lưu ở
  footer (`<Form id>` + `form={…_FORM_ID}`).
- Form/trang có Tab chính (`PageForm`, `PortalProfile`...): đồng bộ URL query param `?tab=...` qua `useTabState` (`window.history.replaceState`). Bảng/danh sách/bộ lọc: bắt buộc lưu toàn bộ phân trang (`page`, `pageSize`), tìm kiếm (`search`), sắp xếp (`ordering`), bộ lọc (`filterKeys`) và khoảng ngày/năm vào URL query params qua `useTableState` hoặc `window.history.replaceState` (F5 không mất filter/trang). Slug công khai (`Page`, `ShortLink`) hỗ trợ giữ nguyên chữ hoa chữ thường kiểu `ToanToChill` (`preserveCase: true`).
- **Tab lịch sử thay đổi cho model `JournalTracker`**: mọi model BE có `JournalTracker` (`history_enabled = True`) khi có trang chi tiết/chỉnh sửa (`[id]/page.tsx`, Admin và Client Portal) **bắt buộc** có tab `?tab=history` (`RecordDetailTabs` + `RecordHistoryView` → `ActivityTimeline` common toàn hệ thống, lọc thao tác, `"Xem hoạt động cũ hơn"`, dịch đủ nhãn field/enum trong `journal-field-prefixes.ts` và `journal-value-prefixes.ts`).
- Lỗi tải bản ghi dùng `QueryErrorState`; soạn thảo dùng `TiptapEditor`/`TiptapContent`.
- **Hiển thị tên người dùng & thời gian chuẩn**: người tạo/chủ sở hữu/người dùng hiển thị **`fullname (username)`**, không có `fullname` thì chỉ **`username`** (dùng `formatUserDisplayName` / `formatOwnerDisplayName` trong `shares/lib/user-display.ts` hoặc `getUserDisplayName`). Mốc thời gian bản ghi (`Cập nhật`, `Tạo lúc`, nhật ký, hoạt động, tệp, phiên, chat…) hiển thị **`dd/MM/yyyy HH:mm:ss (<thời gian đếm>)`** qua `<TimestampText />` (`shares/components/common/timestamp-text.tsx`) hoặc `formatDateTimeWithRelative` (`shares/lib/date-time-format.ts`); cột chỉ có ngày hiển thị **`dd/MM/yyyy`** qua `formatExplicitDate`. Không gọi `format.relativeTime()` rời rạc hay `dateStyle`/`timeStyle` (`code-conventions.test.ts`).

- **Shortcut danh mục gọn, dùng chung**: một icon `+` mở một màn danh sách duy nhất; thêm ở đầu danh sách; bấm Sửa thì form xuất hiện ngay tại dòng đó, hai icon bút/thùng rác đổi thành ✓ Lưu và × Hủy bên phải. Dòng đang sửa có nền/viền nhận diện, không đổ dữ liệu lên form thêm và không lặp nút lưu ở footer. Chỉ một dòng sửa tại một thời điểm; Enter gửi form, Escape hủy nháp tại dòng (không đóng popup), không tự lưu khi blur. Lỗi giữ nháp và hiện ngay tại dòng; đang lưu khóa thao tác gửi/hủy nhưng giữ focus ô nhập. Lưu thành công hoặc hủy trả dòng về chế độ xem và focus về nút Sửa của dòng; popup vẫn mở. Chỉ field cơ bản, ô nhập và nút cùng một hàng khi đủ chỗ; không hiện nhóm nghiệp vụ nền, checkbox cho phép hoặc trường phạm vi. Danh mục dùng chung toàn hệ thống: ai có quyền Thêm/Sửa/Xóa tương ứng thì thao tác, kể cả mục mặc định; không giới hạn theo người tạo. Không thêm cơ chế cá nhân/hệ thống cho shortcode. Dữ liệu nghiệp vụ Portal (nhắc việc, tài sản, thu nhập, hóa đơn…) vẫn giữ phạm vi riêng. Khi lưu không disable ô đang gõ làm mất focus; sau thêm focus về ô tên; chọn Sửa focus vào ô tên của chính dòng.

## Quyền trên UI (ba tầng)

1. Menu: mục khai `permission`; thiếu quyền thì ẩn, module/nhóm hết mục thì ẩn. Module > 5 mục: mọi mục có `section`.
2. Trang: View trả `ForbiddenView` khi thiếu quyền trang.
3. Thao tác: trang chi tiết chỉ xem mặc định (`useEditMode` + `EditModeProvider`, nút Sửa thêm `?mode=edit`).
4. Phạm vi Portal: màn hình Client Portal không hiển thị dữ liệu/mẫu hệ thống chỉ phục vụ Admin (như mẫu email xác minh địa chỉ email, đặt lại mật khẩu, lời mời — nhóm `AUTH`/`NOTIFICATION`), kể cả khi user có quyền Admin (truyền `portalOnly: true` và ẩn các nhóm Admin khỏi bộ lọc/form Portal).

Sidebar: nhóm chỉ một module thì không hiện nhãn module IN HOA.

## Xác minh giao diện

- Với màn hình/luồng đã sửa: tạo hoặc cập nhật test liên quan cho các case bị ảnh hưởng; chạy đúng file test đó.
- Mở UI thật bằng Playwright, kiểm desktop/mobile (gồm 375px), các trạng thái loading/empty/error/success,
  tương tác bàn phím, quyền liên quan, console và network; chụp ảnh rồi xem lại để phát hiện lỗi bố cục.
- Không thể mở UI thì báo rõ chưa kiểm được; không tuyên bố đã xác minh giao diện. Không chạy E2E toàn bộ
  khi người dùng chưa yêu cầu.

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

- **Kiểm UI từng màn/tab (`tnx-review-ui`)**: ưu tiên phạm vi người dùng; mặc định theo code Git diff gồm staged/unstaged/untracked và caller/common/API liên quan; không có code thay đổi thì bản git-diff ghi Không có thay đổi và dừng; muốn toàn hệ thống dùng biến thể global Admin/Portal/Public. Lập inventory, mở từng màn và bấm từng tab/tab lồng, kiểm dialog/form/bảng, desktop/mobile, theme/locale/quyền, xem ảnh và console/network; báo Đạt/Đã sửa/Chưa kiểm kèm bằng chứng. Không suy ra đạt từ đọc source hoặc vài màn mẫu, không tự chạy full suite/E2E/Git. Tạo/cập nhật skill không phải lệnh chạy audit UI. Chi tiết: `docs/rules/frontend.md` mục Rà UI theo màn hình và tab.

Review code chỉ đối chiếu source với các rule giao diện; tự sửa lỗi code đơn giản, không tự thiết kế lại UI, mở browser hoặc mở rộng test/ma trận. Các yêu cầu kiểm giao diện sau sửa chỉ áp dụng khi có nhiệm vụ sửa/kiểm UI được giao rõ.
