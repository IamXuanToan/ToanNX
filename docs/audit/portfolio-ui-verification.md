# Kiểm tra giao diện Hồ sơ năng lực — 30/11/2026

Phạm vi: `/p/portfolio` và form sửa trang loại `PORTFOLIO` trên Client Portal. Giữ nội dung, ảnh,
bộ màu đang lưu; sửa cách áp dụng cấu hình và bố cục trình biên tập.

| Khu vực | Đã kiểm tra | Kết quả |
| --- | --- | --- |
| Nền trang | Gộp bộ màu/nền; đổi lựa chọn sáng/tối/hệ thống, kiểu nút, bốn loại nền và lựa chọn phụ; chọn preset rồi sửa màu | Đạt; preset bỏ đánh dấu khi màu không còn khớp |
| Đầu trang | Các lựa chọn bố cục, avatar, viền, ảnh bìa, vị trí liên hệ và ba checkbox | Đạt; liên hệ đầu/cuối/ẩn áp dụng trên renderer |
| Thẻ & Hiệu ứng | Sáu hover, sáu bề mặt, bo góc, xuất hiện, nhấn mạnh, bố cục liên kết | Đạt; đo CSS cho liên kết/kinh nghiệm/kỹ năng/dự án, không còn hover riêng ghi đè |
| Chữ & Khung | Font, độ rộng, khoảng cách, footer; lưu và tải lại | Đạt; giữ tab trong URL, footer pill có hình viên thuốc |
| Kỹ năng | Thêm, sửa tên rỗng, Escape hủy, Enter cập nhật, focus, xóa, đổi thứ tự bằng bàn phím, lưu/tải lại | Đạt; có test chỉ xem và kiểm tên dài |
| Cài đặt/Lịch sử | Dữ liệu cài đặt sau tải lại, chuyển lịch sử và nút Quay lại | Đạt; nút cố định trên header |
| Responsive | Trang thật tại 375, 768, 1024, 1280, 1366, 1440, 1920px; form kỹ năng tại 375px | Không tràn ngang; đã chụp và xem ảnh desktop/mobile |

Kiểm thử tự động: **31 unit test / 6 file**, **6 Playwright test / 2 spec** đều đạt.
ESLint và Prettier cho phần sửa đạt. Spec form dùng đăng nhập thật, API bản ghi kiểm thử độc lập;
không ghi đè hồ sơ đang công khai. Các spec: `portfolio-appearance.spec.ts`, `portfolio-editor.spec.ts`;
unit gồm `page-theme`, `page-template`, `page-form-tabs`, `page-bio-skills-editor`, `color-input`, `theme-tokens`.

Ở lượt kiểm UI ban đầu, typecheck bị chặn bởi lỗi có sẵn tại `tests/unit/attachment-detail-dialog.test.tsx:143`:
thuộc tính `exact` không thuộc `ByRoleOptions`. Không có lỗi TypeScript từ phần sửa này.

Đối chiếu probe: đã sửa hai cặp chữ tím tương phản thấp, vùng bấm mở dự án 28px thành 40px,
chữ nhãn nhỏ và xuống dòng tiêu đề. Cảnh báo hover của thẻ được giữ vì là lựa chọn người dùng yêu cầu;
chế độ Không có và giảm chuyển động đã được đo riêng. Hai cảnh báo chuyển động của FAB góp ý
thuộc widget dùng chung, không thuộc cấu hình hiệu ứng trang. Cảnh báo viền so với nền trắng không
áp dụng cho hồ sơ nền tối; mô tả kinh nghiệm/dự án dài giữ nguyên nội dung người dùng.

Cập nhật commit-push 30/11/2026: lỗi ByRoleOptions.exact đã được sửa; typecheck và production build toàn dự án đạt. Chi tiết: [kiểm tra CI](commit-push-verification-2026-11-30.md).
