# Nút nổi Góp ý / Báo lỗi

## Trang sử dụng và cấu hình

`PublicFeedbackWidget` hiển thị trên trang tùy chỉnh công khai và trang trung gian link rút gọn.
Tại **Hệ thống → Cấu hình**, sửa `public_feedback_config` để chọn ảnh công khai và kích thước nút:
Nhỏ `sm` (40px), Vừa `md` (48px, mặc định), Lớn `lg` (60px), cùng thang kích thước với chatbot.
Cỡ nút áp dụng toàn hệ thống; vị trí và cỡ popup được nhớ riêng trên từng trình duyệt.

Cấu hình lưu `{avatar_id, launcher_size}` trong Setting riêng tư, chỉ người có quyền sửa cấu hình mới đổi được.
API public chỉ trả `public_feedback_avatar_url` đã kiểm tra và `public_feedback_launcher_size`; không trả ID ảnh
hoặc cấu hình thô. Giá trị cũ chưa có launcher_size dùng `md`, ảnh bị xóa/riêng tư dùng biểu tượng dự phòng.
Thay ảnh giữ cỡ đã chọn và ngược lại. Không có migration hoặc biến môi trường mới.

## Kéo, mở và đổi cỡ

Chatbot và góp ý dùng chung `useFloatingWidget` và `FloatingWidgetResizeHandles`.
Kéo hơn 5px là di chuyển; trong lúc kéo tắt transition vị trí, giữ pointer capture, không chọn văn bản.
Thả sẽ hít vào cạnh gần nhất trong bốn cạnh và lưu tỷ lệ vị trí để đổi viewport vẫn nằm trong màn hình.
Click tổng hợp sau khi kéo không mở nhầm form; Enter/Space mở được, Escape đóng và trả focus về nút.
Hủy pointer hoặc mất capture không mở form.

Popup chọn khoảng trống trên/dưới hoặc bên cạnh nút để mở vào trong viewport. Desktop kéo cạnh/góc để đổi cỡ;
nút Khôi phục kích thước xuất hiện khi đã chỉnh. Mobile thu gọn theo viewport, không hiện các cạnh kéo desktop.
Khóa trình duyệt: `feedback_widget_position`, `feedback_popup_size`; độc lập khóa chatbot.

## Form gửi góp ý

Form có header cố định, thân cuộn và footer Đóng/Gửi cố định. Nội dung theo thứ tự:
trang nhận góp ý, loại phản hồi, nội dung (5–2000 ký tự), tên và email liên hệ tùy chọn.
Ô nhập không có icon trang trí; dùng token xanh thương hiệu, primitive shadcn và Light/Dark hiện có.
Không tự bật bàn phím điện thoại khi mở; focus vào khung trước, Tab đi qua các control có nhãn.

Gửi thành công hiện trạng thái cảm ơn và nút Gửi góp ý khác. Gửi lỗi hiện lỗi tại form và giữ nháp để thử lại.
Đóng form chưa gửi giữ nội dung trong lần mở trang hiện tại. Giữ honeypot, rate limit và API góp ý sẵn có;
thông báo tới chủ trang vẫn do backend xử lý qua NotificationService.

## Kiểm chứng

Unit test kiểm kéo không mở nhầm, hủy gesture, chọn cỡ nút, lưu/khôi phục cỡ popup, viewport 375px,
focus Escape, gửi lỗi/thử lại và thay ảnh/cỡ trong cấu hình. Backend kiểm quyền sửa, ảnh công khai,
ba giá trị kích thước hợp lệ và từ chối giá trị sai. Test backend chỉ chạy trên PostgreSQL local.

Kết quả kiểm tra ngày 04/12/2026:

- Backend cấu hình/public settings: 17 ca đạt; mypy SettingService và Ruff đạt.
- Các test tương tác Góp ý, popup chatbot, form cấu hình và giữ URL màn cấu hình: 14 ca đạt.
  Nhóm quy ước/structure/theme/toast chạy bổ sung có 585 ca đạt, một ca quét toàn source tìm giờ thiết bị
  timeout ở ngưỡng 5 giây; chạy lại riêng vẫn timeout, không đổi ngưỡng hoặc bỏ assertion.
- Đã mở trang link rút gọn thật trên dev local với API giả lập: kéo/thả, không mở nhầm sau kéo,
  resize/lưu/khôi phục, lỗi gửi/giữ nháp/thử lại, thành công, desktop và viewport 375px, Light/Dark.
  Chụp và xem ảnh; popup mobile rộng 343px, nằm trong viewport, footer luôn thấy. Dữ liệu trang trong ảnh là giả.
- Probe của skill chạy trên trang thật với API giả lập ở 375/1366px. Phát hiện viền ring của primitive
  chồng viền popup và chữ đơn côi: đã bỏ ring, thêm text-pretty. Cảnh báo P1–P5 về tương phản favicon/domain
  và footer Powered by ToanNX thuộc trang trung gian phía sau, ngoài widget, chưa sửa trong task này.
  Cảnh báo căn mép input/nút do hai ô liên hệ nằm thành hai cột ở desktop là chủ ý; mobile một cột.
- Chưa kiểm thao tác chọn/lưu kích thước trên UI Admin thật: lượt mở bị hệ thống duyệt tự động chặn do hết hạn mức
  dịch vụ duyệt, không phải kết luận thao tác không an toàn. Hành vi giữ ảnh/cỡ đã được kiểm bằng unit test và API local.
- Tài liệu RAG được đồng bộ vào PostgreSQL local không gọi embedding; không thay cấu hình/dữ liệu production.
  Phiên dev dùng font dự phòng vì môi trường chặn tải Google Fonts; chưa kết luận production visual hoặc bộ kiểm thử E2E đầy đủ.
