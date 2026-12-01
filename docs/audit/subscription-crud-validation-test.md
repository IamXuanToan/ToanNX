# Kiểm thử form dịch vụ và shortcode — 30/11/2026

Phạm vi: `/vi/ca-nhan/dich-vu/tao-moi`, trang chi tiết/sửa cùng form; bản tiếng Anh `/en/portal/subscriptions/new`. Chạy trên `localhost:3001`/`8001`, tài khoản mẫu, chỉ tạo và dọn bản ghi có tiền tố E2E/QA.

## Lỗi và thay đổi

- Nhóm dịch vụ chỉ có enum ảo nên không sửa được trong danh sách. Bổ sung danh mục mặc định và ghép enum với mục thật, giữ tham chiếu cũ, bỏ lựa chọn trùng.
- Nhà cung cấp bỏ lựa chọn rỗng “—”, gợi ý kèm URL. Theo cập nhật sau cùng: ô Trang quản lý dịch vụ bị khóa nhập, lấy theo nhà cung cấp đang chọn; đổi nhà cung cấp cập nhật hoặc xóa URL tương ứng. Có nút Mở nhanh ở tab mới, chỉ HTTP/HTTPS với `noopener noreferrer`.
- Thêm kind `PAYMENT_METHOD`, FK nullable `payment_method_ref`, binding/serializer/joins/bảo vệ xóa/thay thế, mẫu Tiền mặt và Chuyển khoản. Chuỗi thanh toán cũ vẫn tương thích. Không nới RBAC hoặc phạm vi owner của dịch vụ.
- Lỗi API snake_case được nối với field camelCase hiển thị, gồm ID tham chiếu ẩn. Lỗi tên/URL shortcode hiện ngay dưới ô; giữ nháp và căn hàng ổn định. Nút Thêm thực sự tạo mục thay vì chỉ xóa nháp; chỉ quyền Sửa không hiện form thêm bị khóa.
- Phí bằng 0 hợp lệ; giới hạn tiền, chu kỳ tùy chỉnh và mốc nhắc khớp API. Thông báo dài và URL dùng i18n. Mốc nhắc 0–365 hiện thành chip.
- “Ngày neo” đổi thành ngày gia hạn cố định, search select có lựa chọn dùng ngày gia hạn tới; ẩn khi chu kỳ tuần/tùy chỉnh. PATCH ngày trống được chuẩn hóa, không ghi NULL vào cột NOT NULL.
- Tải lại tiền tệ không reset dữ liệu đang nhập. Ngày mặc định theo ngày local thay cho cắt ISO UTC.
- Ô phí/tỷ giá dùng chế độ chuỗi của NumberInput, không chuyển qua float khi nhập hoặc tải bản ghi, tránh làm tròn tiền lớn. Đổi tên danh mục không tự bật lại mục đã tắt.
- Diễn giải rõ cài đặt tự gia hạn tại nhà cung cấp và bật/tắt theo dõi. Ứng dụng không tự thu tiền. Dịch nhãn đóng dialog.
- E2E bắt được toast xếp ở trên phải chặn nút Sửa sau khi lưu. AppProviders chuyển toast xuống dưới phải, mobile chừa khoảng 80px và safe area để không che thanh điều hướng. Nhãn đóng toast được dịch; số thông báo cho từng thao tác vẫn giữ nguyên.
- Viền focus bị vùng cuộn shortcode cắt ở hai mép. Common InlineLookupManager chừa đệm 4px; đã đo vùng viền 3px nằm trong khung cuộn và chụp/xem ảnh `frontend/.playwright-cli/subscription-focus-ring.png`.

## Bằng chứng

- Vitest: 570 ca liên quan đạt (form, common select/shortcode, API contract, messages, cấu trúc, token và toast); chạy lại 30 ca select/shortcode/form sau đổi nút Thêm, 5 ca hook shortcode sau sửa trạng thái và 22 ca input/form sau sửa độ chính xác tiền; tất cả đạt.
- Playwright `subscription-crud-validation.spec.ts`: đạt. Kiểm lỗi trường bắt buộc trước API, URL bị khóa và nút Mở nhanh lấy đúng URL từ nhà cung cấp, viền focus không bị cắt, nhóm mặc định sửa được, thêm/sửa danh mục tại dòng, chọn phương thức mẫu, chu kỳ tuần ẩn ngày cố định, tạo phí 0, xem/sửa, mỗi lần lưu một toast mới và dọn dữ liệu bằng DELETE.
- Cập nhật focus/URL: 26 ca Vitest form/shortcode/i18n đạt; ESLint và TypeScript đạt. URL được đồng bộ khi đổi nhà cung cấp, nhà cung cấp không có URL sẽ xóa URL cũ.
- API local: 21 kiểm tra đạt, gồm 401/403/404, cách ly owner, sai loại danh mục, không xóa mục đang tham chiếu, mốc ngày/phí/URL/chu kỳ sai và PATCH ngày cố định trống.
- Nhà cung cấp trên UI: URL `https://invalid` bị API từ chối 400, lỗi ngay ô URL; sửa thành URL hợp lệ → thêm/sửa thành công; bản nháp dịch vụ và URL gợi ý được giữ; xóa bản ghi thử thành công.
- Monkey test đã đăng nhập: seed `20261130`, 25 bước trên hai locale, 0 phát hiện. Báo cáo local `.playwright-cli/subscription-monkey-auth/monkey-report.json`. Các nhánh quyền được kiểm riêng qua API.
- Đã chụp và xem ảnh 375/768/1440px, hai locale; không tràn ngang. Ảnh `.playwright-cli/subscription-final-{vi,en}-{375,768,1440}.png`, lỗi shortcode `.playwright-cli/subscription-provider-error.png`. Giữ màu/font/token sẵn có, không đổi theme.
- Đã xem ảnh toast desktop/mobile; mobile 375×812 có đáy toast ở y=732, chừa 80px cho điều hướng, nút Lưu vẫn bấm được. Ảnh `.playwright-cli/subscription-toast-{desktop,mobile}.png`. E2E Lưu → Sửa đạt sau sửa vị trí toast.
- TypeScript, ESLint phần sửa, Ruff phần sửa, OpenAPI validate và kiểm migration lệch model đạt. Migration 0017–0019 đã áp dụng local; API types và RAG đã đồng bộ (không nhúng vector).

## Giới hạn

- Pytest của hai endpoint tạo/sửa chưa chạy được: 3 lỗi setup do tài khoản PostgreSQL local `postgres` trong rule không xác thực được. Không thay tài khoản/password/env để né kiểm tra. Kết quả API/E2E local không thay thế hoàn toàn pytest trên DB test.
- Mypy 10 file bị chặn bởi import tồn tại từ trước tại `app/system/models/user.py`: thiếu `app.workspace.models.workspace_setting`; không có lỗi mới được báo trong file thuộc phạm vi sửa.
- Seed migration 0018 chỉ thêm dữ liệu khi DB đã có tài khoản, vì owner vẫn là metadata nguồn tạo bắt buộc của schema cũ. Không ghi đè mục đã đổi tên/tắt.
- Kiểm Sonner là kết quả thao tác UI; chưa kiểm gửi thật email/Telegram/push hoặc chạy cron thông báo trong lượt này.
- Cache dev `.next/dev` bị kẹt và Windows từ chối đổi tên thư mục cache; các lần E2E timeout ngay ở `page.goto` trong giai đoạn này là lỗi môi trường. Đã khởi động lại server local 3001/8001 với `NEXT_DIST_DIR=.next-e2e` (đã được next.config/tsconfig hỗ trợ), không đổi env/source cấu hình. Sau phục hồi, trang trả 200 và E2E đạt. Lần chạy hiện tại dùng thư mục build này.
