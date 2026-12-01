# Danh mục shortcode dùng chung, quyền CRUD và focus

Ngày 29/11/2026. Quyết định mới thay thế đề xuất chia SYSTEM/PERSONAL: danh mục dùng chung, người có quyền tương ứng được tạo/sửa/xóa, kể cả mục mặc định. Người dùng đã xác nhận rõ việc áp dụng quyền CRUD cho chủ đề mặc định sau khi bộ duyệt tự động yêu cầu xác nhận phạm vi này.

## Thay đổi

- WorkspaceOption (7 nhóm), SubscriptionProvider, InvoiceType, ReminderTopic, Platform và ClassificationRule dùng chung. PagePath vốn là danh mục chung và giữ quyền CRUD hiện có. Service dùng lại CoreCrudService với `owner_field = None`; không thêm lớp scope, field hay migration. Owner legacy được giữ làm thông tin người tạo; đầu vào owner_id cũ không cho đổi nguồn tạo của danh mục mới.
- Bỏ lọc owner và điều kiện manage_all khỏi các selector; bảng nền tảng Portal lấy danh mục chung. Chủ đề mặc định không còn bị khóa riêng; quyền UPDATE/DELETE áp dụng như mục thường. Seed nền tảng theo code dùng lại bản hiện có giữa các user, không tạo bộ riêng mỗi người. Quy tắc phân loại đang bật dùng chung.
- Chỉ mở phạm vi danh mục, không mở dữ liệu nghiệp vụ: nhắc việc, tài sản, dịch vụ, két sắt, thu nhập, hóa đơn, file và báo cáo vẫn giữ quyền/owner. Thay thế danh mục kiểm từng tài nguyên cha trước khi ghi; thiếu quyền hoặc tài nguyên của người khác gây rollback. Xóa danh mục đang được dùng vẫn có bảo vệ tham chiếu.
- Common giữ một màn danh sách với thêm/sửa phía trên. Ô tên, URL và nút chung một hàng từ sm trở lên, mobile xếp dọc. Khi lưu dùng readOnly thay cho disabled để không làm input mất focus; node input và callback ref ổn định. Sau lưu/reset hoặc chọn Sửa focus về ô tên; đóng trả focus về nút cộng. Không thêm dependency.
- Sửa các test owner cũ của danh mục theo contract dùng chung; giữ nguyên test 401/403, thêm/giữ test ID không tồn tại, bulk rollback và danh mục do người khác tạo. Tách test chủ đề về mỗi endpoint một file. Test thay thế danh mục xác nhận không cấp quyền sửa thiết bị riêng của người khác. Test nghiệp vụ tài chính vẫn kiểm dữ liệu riêng theo owner.

## Xác minh

- Backend: 86 test trong 46 file endpoint liên quan đạt; gồm đọc/tạo/sửa/xóa/history/bulk/replace, chủ đề mặc định, tham chiếu, seed dùng chung và owner isolation của nghiệp vụ. Mypy 16 file nguồn đạt; Ruff phần Python sửa đạt. Model không đổi: `makemigrations --check --dry-run` không phát sinh migration.
- Frontend: 14 test trong 7 file luồng liên quan; thêm test giữ focus khi request chờ, sau lưu và chọn sửa. 540 test quy ước trong 4 file về code, cấu trúc, một đơn vị/file và messages đạt. Typecheck, ESLint/Prettier phần sửa đạt. Không chạy toàn bộ suite.
- Playwright headless với backend thật, 1366×900 và 375×812: tạo/xóa nhà cung cấp thử, xác nhận control chung một hàng ở desktop; giữ focus trong request đang chờ, sau lưu, chọn Sửa và đóng; mobile không cuộn ngang. Đã chụp và xem `.playwright-cli/shared-lookup-desktop.png`, `shared-lookup-mobile.png`; dữ liệu QA đã xóa. Không có pageerror trong luồng. Request auth/me 401 lúc khôi phục phiên và cảnh báo CSS preload của Next dev được tách khỏi tương tác đã xác minh.
- Đã sinh lại API types sau thay help_text owner_id; đồng bộ rule, skill fix, common catalog, tài liệu module/feature và RAG. RAG đã sync; parity rule/skill đạt.

Chưa deploy production. Không gửi email/Telegram thật, không thay dữ liệu production; không gộp/xóa những danh mục legacy có tên trùng giữa các người tạo.
