# Hoàn thiện Portal, trang công khai và báo cáo

## Hành vi

- Nhắc việc chọn Dương/Âm, nhập ngày âm và nhìn thấy ngay ngày dương UTC+7; chuyển đổi bằng thư viện `lunar-vn` chạy offline, không còn công thức thiên văn riêng. Lặp đi qua cả tháng thường/nhuận cùng số; ngày 30 thiếu thì mặc định ngày cuối tháng, giữ ngày 30 gốc.
- Ô chọn danh mục chỉ có icon `+` mở một màn danh sách có thêm/sửa phía trên; Sửa/Xóa ở từng dòng theo quyền danh mục. Áp dụng WorkspaceOption (7 nhóm), SubscriptionProvider, InvoiceType, Platform, PagePath và ReminderTopic. Danh mục đang dùng được tắt hoặc thay thế trước xóa; thay thế kiểm cả quyền cập nhật tài nguyên cha và thực hiện trong transaction.
- Sản phẩm cho sửa dữ liệu lấy từ URL, mô tả, tiền tệ/giá, CTA, nhãn tự nhập; nơi bán có màu, website/favicon/ảnh thủ công. Bộ lọc Tất cả giữ tổng sản phẩm.
- Trang công khai có chiều cao ít nhất màn hình, footer minimal/pill/hidden và huy hiệu trang trí nổi ngoài avatar. Shortlink không diễn đạt như đã kiểm duyệt an toàn hay xác minh danh tính.
- FAB góp ý kéo thả không mở popup; bấm sau kéo hoạt động bình thường, gửi lỗi giữ nội dung. Avatar được quản trị tại cấu hình public_feedback_config bằng ảnh công khai trong thư viện.
- Telegram lưu đăng ký đang chờ qua F5. Xác nhận và tin thử qua outbox; queued khác sent. Bot chung qua ENV, không có token riêng theo người dùng.
- Báo cáo có biểu đồ toàn chiều ngang và xuất Excel/Word theo cùng kỳ/bộ lọc. Trang quyên góp có tổng quan, xu hướng, cơ cấu quà và bảng cá nhân theo kỳ ngày.

## Luồng và file chính

Backend: các service Reminder/LunarCalendar, WorkspaceOptionReference, WorkspaceLookupReplacement, InvoiceTypeReplacement, NotificationService/Dispatcher, PublicSeoService, ReportQueryService/ReportExportService. Frontend tải dữ liệu qua React Query, service, apiClient; inline CRUD dùng InlineLookupSelect/InlineLookupManager và form nền tảng hiện có.

Ngoại lệ generateMetadata chỉ đọc endpoint public SEO an toàn, có cache backend; không chuyển cookie, không gọi resolve và không tăng click. Nội dung trang vẫn tải ở Client, có request trên Network. Sitemap chia phần 1.000 URL và loại trang nháp, link khóa/tắt/xóa/hết hạn; slug giữ nguyên case.

## Giới hạn và bảo trì

Xuất cần report.read + income.read. Portal luôn scope PERSONAL kể cả Admin; ADMIN cần manage_all, bỏ scope ở summary/monthly giữ hành vi cũ. XLSX tối đa 10.000 dòng, DOCX 1.000 dòng, 10 MB và 3 lượt/phút. File trả trực tiếp private/no-store; không xuất URL chứng từ. Tổng chỉ cộng AmountStatus.OK, tiền chưa biết để trống. Excel ghi chuỗi dạng text, không thực thi công thức từ nội dung người dùng.

Không gửi Telegram trực tiếp trong request/webhook. Dispatcher kiểm lại owner/chat/event/trạng thái trước gửi. Cấu hình avatar chỉ công khai URL ảnh hợp lệ; xóa/chuyển riêng tư làm mới cache sau commit. Danh mục lưu FK mới và snapshot legacy; không xóa các cột legacy trước khi rà toàn bộ caller.

Xem [plan](../plans/2026/11/29/portal-public-pages-bugfix-plan.md) và README các module để biết contract/migration; [kiến trúc hạ tầng](../architecture/infrastructure.md) quy định cache/free-tier.

Kiểm kê API ngoài: [external-api-inventory](../architecture/external-api-inventory.md). Phạm vi thư viện: ngày dương 1900–2100; ngày âm cuối năm 2100 sang 2101 không được hỗ trợ. Field `lunar_leap_policy` cũ vẫn đọc được cho tương thích nhưng không còn hạn chế kỳ lặp; form và AI không hỏi chính sách này. Kỳ mới vẫn sinh khi hoàn thành kỳ hiện tại theo luồng Nhắc việc sẵn có.

Shortcut Quy tắc phân loại của nền tảng cũng dùng `InlineLookupManager`: chỉ icon `+`, một màn thêm/sửa và danh sách, Sửa/Xóa từng dòng. Giữ regex tester và quy tắc nháp; bật/tắt trong form sửa, xóa nháp cũng có xác nhận. Dữ liệu danh sách dùng `listAll`; hook component gọi mutation module thay vì service trực tiếp.

## Danh mục dùng chung theo quyền CRUD

WorkspaceOption (7 nhóm), SubscriptionProvider, InvoiceType, ReminderTopic (gồm mục mặc định), Platform/ClassificationRule và PagePath dùng chung, không giới hạn theo owner. Mỗi thao tác vẫn cần quyền READ/CREATE/UPDATE/DELETE tương ứng. Không thêm field phạm vi hay migration mới; owner cũ giữ để truy vết. Thay thế danh mục không cấp quyền sửa dữ liệu nghiệp vụ của người khác. Common giữ ô nhập/nút trên một hàng ở desktop, không disable ô đang nhập khi lưu; sau lưu hoặc chọn Sửa focus về ô tên, đóng trả focus về nút cộng.
