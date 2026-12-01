# Hồ sơ — Thông báo theo cụm chức năng (30/11/2026)

## Kết quả

- Bỏ tìm kiếm, bộ lọc loại/module và phân trang. Toàn bộ sự kiện API cho phép được chia theo chức năng bằng Accordion mở nhiều cụm độc lập; cụm đầu mở mặc định, tiêu đề có số sự kiện.
- Sự kiện kỹ thuật vẫn hiện, có nhãn riêng. Nháp giữ ở hook cha khi đóng/mở cụm, lưu toàn bộ sự kiện một lần. Trong lúc lưu khóa các lựa chọn để không mất thay đổi do phản hồi request trước đó.
- Mỗi dòng có mô tả và các checkbox kèm nhãn kênh bấm được. Mobile xuống thành hai cột, không cuộn bảng ngang. Giữ khóa Trong app cho sự kiện lỗi, quyền cập nhật, trạng thái Telegram chọn một phần và tập kênh khả dụng.
- Trình duyệt dùng icon, mô tả ngắn và trạng thái Đã bật/Chưa bật/Đang bị chặn. Trường hợp bị chặn hiển thị hướng dẫn, bỏ nút bật đang bị khóa; vẫn chỉ xin quyền khi người dùng bấm.
- Telegram dùng icon local, mô tả ngắn và nút Thêm nhóm ở tiêu đề; trạng thái chưa kết nối gọn. Gỡ nơi nhận cần xác nhận trước khi gọi API, giữ lại hộp xác nhận nếu mutation lỗi.
- Áp dụng chung popup Hồ sơ và trang Hồ sơ. Không đổi API, model, migration hay quyền. URL lọc cũ không còn giới hạn sự kiện hoặc làm thay đổi state bảng Cài đặt phía sau.

## Kiểm chứng

- 561 test frontend liên quan đạt: gom đủ sự kiện nghiệp vụ/kỹ thuật, nháp ở nhiều cụm, không bị URL lọc cũ giới hạn, nhãn kênh bấm được, khóa quyền/lỗi, trạng thái Telegram, Push mặc định/chặn/đã bật/không hỗ trợ, Hồ sơ, i18n và quy ước component/hook/code.
- ESLint và TypeScript kiểm trên phần sửa; không thêm dependency.
- Playwright mở URL thực `cai-dat?profile=open&profileTab=notifications`: không còn searchbox/combobox/phân trang trong popup. Dữ liệu local có 17 sự kiện thuộc 4 cụm (Tài chính 3, Hệ thống 9, Tiện ích 1, Cá nhân 4), gồm 4 sự kiện kỹ thuật.
- Mở tất cả cụm, sửa một kênh, đóng/mở lại vẫn giữ nháp. API PUT giả lập nhận đủ 17 sự kiện; không thay tùy chọn thật.
- Playwright giả lập nhóm Telegram: Hủy hộp xác nhận không gửi DELETE; Xác nhận gửi đúng 1 DELETE, danh sách cập nhật về trạng thái rỗng. Không gỡ nhóm hoặc gửi tin Telegram thật.
- Đã chụp và xem ảnh desktop 1440px, mobile 375px, tablet 768px, Light/Dark. Không tràn ngang mobile, không pageerror/console error hoặc API lỗi trong lượt kiểm chứng thành công.
- Đã chạy `ui-ux/scripts/probe.mjs --quick` bằng Playwright sẵn có, kèm phiên đăng nhập local. Probe quét cả trang nền sau overlay nên báo thêm màu/chữ/nút/tab cũ ngoài phạm vi; không coi toàn bộ probe là đạt. Hai nhãn mới Trạng thái Push/Kỹ thuật hơi thiếu tương phản đã đổi sang `text-foreground`. Bố cục và tương tác của phần Thông báo được kiểm riêng trong popup.
- Đã cập nhật tài liệu module/chức năng và đồng bộ tri thức Portal local bằng `sync_assistant_knowledge --no-embed`.

Ảnh/log kiểm chứng ở `.playwright-cli/notifications-grouped-*.png`, `.playwright-cli/notifications-probe/` và
`.playwright-cli/grouped-notifications-final.json`. Phiên đăng nhập test được dọn sau khi hoàn tất.
