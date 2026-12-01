# Module Finance (`finance`)

Theo dõi khoản thu, hóa đơn/chứng từ, nền tảng thu tiền và thuế suất, quy tắc tự phân loại giao dịch, kết nối
SePay nhận biến động số dư. Phụ thuộc `system` (tiền tệ, file riêng tư).

- BE: `backend/app/finance/` · FE: `frontend/src/modules/finance/`
- URL quản trị: `/quan-tri/tai-chinh/...` · nhóm `finance` (Tổng quan, Báo cáo, Thu nhập, Hóa đơn toàn sàn)
- URL cá nhân (Portal): `/ca-nhan` (Dashboard hợp nhất cùng Workspace & Ủng hộ) và `/ca-nhan/tai-chinh/...` (Báo cáo, Thu nhập, Hóa đơn, Nền tảng kèm dialog phím tắt `+` / `Alt+R` quản lý Quy tắc phân loại, Kết nối SePay riêng của tài khoản)
- Cài đặt SePay: [../../guides/finance-setup.md](../../guides/finance-setup.md)

## Model

`Income`, `Invoice` (file chứng từ riêng tư, gắn nhiều khoản thu), `Platform` (có `color` HEX `#RRGGBB` tự cân chỉnh độ tương phản Light/Dark trên biểu đồ; seed mặc định gồm Facebook, YouTube, TikTok, Shopee và `Donate` 0% không khấu trừ), `PlatformTaxRate`,
`ClassificationRule`, `SepayConnection` (API token lưu mã hóa bằng `SecretCipher`).

## Quyền

| Class                | Tài nguyên                  | `MEMBER`                     |
| -------------------- | --------------------------- | ---------------------------- |
| `IncomePermission`   | `income` (+ `manage_all`)   | read, create, update, delete |
| `InvoicePermission`  | `invoice` (+ `manage_all`)  | read, create, update, delete |
| `PlatformPermission` | `platform` (+ `manage_all`) | read, create, update, delete |
| `RulePermission`     | `rule` (+ `manage_all`)     | read, create, update, delete |
| `ReportPermission`   | `report`                    | read                         |
| `SepayPermission`    | `sepay`                     | manage                       |

## Màn quản trị (Admin)

Quản trị viên có quyền `manage_all` và `system.user.read` có thể lọc Tổng quan, Báo cáo, Khoản thu, Hóa đơn theo từng người dùng (`?owner=`).

| Cụm       | Màn                 | Route                  |
| --------- | ------------------- | ---------------------- |
| Tổng quan | Dashboard · Báo cáo | `tai-chinh`, `bao-cao` |
| Giao dịch | Khoản thu · Hóa đơn | `thu-nhap`, `hoa-don`  |

## Màn cá nhân (Client Portal)

Người dùng tự quản lý dữ liệu tài chính cá nhân; danh mục nền tảng/quy tắc dùng chung theo quyền tại Dashboard hợp nhất `/ca-nhan` và `/ca-nhan/tai-chinh/...` (luôn khóa dữ liệu theo tài khoản đang đăng nhập và ẩn bộ lọc/cột người dùng, kể cả khi người dùng có `manage_all`):

| Cụm              | Màn                                          | Route                                  |
| ---------------- | -------------------------------------------- | -------------------------------------- |
| Tổng quan        | Dashboard hợp nhất · Báo cáo                 | `/ca-nhan`, `bao-cao`                  |
| Giao dịch        | Khoản thu · Hóa đơn                          | `thu-nhap`, `hoa-don`                  |
| Cấu hình | Nền tảng/quy tắc dùng chung · Kết nối SePay cá nhân | `nen-tang`, `ket-noi-sepay` |

## Sự kiện thông báo

`finance.income.received`, `finance.income.needs_review`, `finance.sepay.webhook_auth_failed` (hằng ở
`constants/finance_notification_event.py`; mọi link thông báo trỏ về Client Portal `/portal/finance/...`).

## Webhook

`finance.sepay`: SePay gọi khi có biến động số dư; khai trong `ModuleDescriptor.webhooks`, hiện ở
Hệ thống → Webhook.

## Chức năng liên quan

[File công khai và riêng tư](../../features/attachment-visibility.md): chứng từ luôn riêng tư.

## Danh mục loại hóa đơn và tạo nền tảng tại chỗ (29/11/2026)

`InvoiceType` có owner/name/semantic_code/is_active/sort_order, CRUD `/finance/invoice-types` cùng history/bulk. `Invoice.doc_type_ref` nullable, mã `doc_type` cũ giữ nguyên để tương thích. Mã nền không đổi sau tạo; đổi tên không ảnh hưởng báo cáo. Xóa loại đang dùng trả 409; action replace kiểm quyền sửa hóa đơn và chạy qua InvoiceService, rollback toàn bộ khi có lỗi. Form thu nhập chọn nền tảng từ DB bằng ô tìm kiếm, quản lý nền tảng tại trang riêng. Loại hóa đơn dùng InlineLookupSelect: Sửa/Xóa tại từng dòng, sửa dòng khác không đổi lựa chọn form cha; chỉ chọn UUID của bản ghi DB, snapshot cũ chỉ là placeholder. Danh mục/nền tảng dùng chung, owner cũ chỉ ghi nhận người tạo; Trợ lý luôn bị khóa vào dữ liệu cá nhân.

### Báo cáo và tệp Excel/Word

GET `/finance/audit/export?year=2026&export_format=xlsx|docx` dùng cùng filter với summary/monthly: owner, platform, currency, tax_status, source, amount_status, search, needs_review, has_invoice và kỳ năm/tháng. Tên `format` là tham số riêng của DRF, không dùng để chọn tệp. `scope=PERSONAL` khóa owner vào người gọi kể cả ADMIN; `scope=ADMIN` yêu cầu income.manage_all. Bỏ scope ở summary/monthly giữ hành vi cũ; export mặc định PERSONAL. Xuất cần cả report.read và income.read, tối đa 3 lượt/phút/người.

Mỗi tệp được dựng từ một snapshot chi tiết đã lọc, tổng chỉ cộng AmountStatus.OK. Excel có Tổng quan/Theo tháng/Giao dịch, hàng đầu cố định, lọc cột, kiểu ngày/số, khổ A4 ngang và độ rộng cột. Word A4 ngang, font Calibri, đầu bảng lặp và số trang; không có URL file riêng tư. Chuỗi Excel ghi dạng text để không thực thi công thức. Tối đa 10.000 dòng XLSX, 1.000 dòng DOCX, 10 MB; quá giới hạn trả 422 để thu hẹp bộ lọc. Tệp trả trực tiếp `private, no-store`, không đưa lên R2.

Bộ lọc loại hóa đơn nhận cả enum cũ và UUID danh mục trong cùng tập OR; tên hiển thị ưu tiên doc_type_ref.name.

Shortcut Quy tắc phân loại của nền tảng cũng dùng `InlineLookupManager`: chỉ icon `+`, một màn thêm/sửa và danh sách, Sửa/Xóa từng dòng. Giữ regex tester và quy tắc nháp; bật/tắt trong form sửa, xóa nháp cũng có xác nhận. Dữ liệu danh sách dùng `listAll`; hook component gọi mutation module thay vì service trực tiếp.

Ngoại lệ `ClassificationRule` được giữ popup form đầy đủ theo rule frontend. Trên bảng Nền tảng, mỗi trigger gắn với đúng `platformId` của dòng; không có nút `+` rời mở nháp khi chưa chọn nền tảng. Đóng popup trả focus về nút của dòng đó.

Danh mục InvoiceType, Platform và ClassificationRule dùng chung theo quyền CRUD, không yêu cầu manage_all để thao tác mục người khác tạo. Nền tảng trong Portal không còn lọc owner; seed mặc định dùng lại danh mục theo code, không tạo bộ riêng cho mỗi user. Quy tắc phân loại đang bật áp dụng chung. Khoản thu, hóa đơn, file và báo cáo vẫn giữ kiểm quyền/owner hiện có.

Shortcut danh mục sửa trực tiếp trong dòng qua `InlineLookupManager.editingId`: form thay nội dung dòng, ✓ Lưu / × Hủy thay icon bút/thùng rác. Form đầy đủ vẫn được tái sử dụng; không lặp thanh nút footer khi sửa, giữ popup sau lưu/hủy và trả focus về nút Sửa. Xem [luồng Portal](../../features/portal-public-pages-and-reports.md).

### Form Thu nhập và shortcut Nền tảng (30/11/2026)

- Form tạo không reset bằng `values` khi tiền tệ refetch; chỉ điền tiền tệ gốc nếu chưa chọn, giữ ngày nhận và nội dung đang nhập. Đổi tên nền tảng đã chọn không ghi đè tiền tệ người dùng vừa chọn.
- Tiền gốc/tỷ giá giữ chuỗi thập phân khi đọc bản ghi và gửi API; xem trước vẫn là ước tính, backend tính chính thức. Ngày tra tỷ giá/mốc thuế lấy từ ngày đang chọn, không cắt ngày UTC sau khi chuyển múi giờ.
- Lỗi API snake_case ánh xạ tới field FE tương ứng. Schema chặn tiền/tỷ giá bằng 0, ngày không hợp lệ, thuế ngoài 0–99.99%; không bắt tỷ giá tay đang ẩn khi dùng tiền gốc. Trường số gốc để trống của giao dịch ngân hàng đã khóa được bỏ khỏi payload sửa.
- Cột chính gồm thông tin nhận tiền, tiền tệ/số gốc, tỷ giá khi cần và nội dung/ghi chú; cột phụ xem trước và khấu trừ. Trạng thái đang tra/lỗi được phân biệt, chưa có tỷ giá thì không hiển thị số 0 như kết quả quy đổi thành công.
- Giữ API, quyền danh mục dùng chung và owner isolation của khoản thu. Không đổi schema/model backend hoặc gọi dịch vụ tỷ giá ngoài trong test UI.

### Nền tảng dùng trang quản lý riêng

Nền tảng có nhiều cấu hình (tiền tệ, trạng thái, ghi chú, quy tắc và mốc thuế), nên form Thu nhập chỉ hiển thị ô chọn có tìm kiếm từ DB, không có nút `+` hoặc popup CRUD. Thêm/sửa nền tảng tại mục Nền tảng trong menu Tài chính. Không ẩn bớt trường để ép thành shortcut; shortcut chỉ cho danh mục đơn giản khoảng 2–3 trường cơ bản. Danh mục vẫn dùng chung theo quyền, khoản thu vẫn riêng theo owner.
