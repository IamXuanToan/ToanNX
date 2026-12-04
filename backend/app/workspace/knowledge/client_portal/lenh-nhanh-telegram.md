# Lệnh nhanh và Telegram

## Lệnh nhanh 0 token
Gõ trên Web hoặc Telegram, không tốn lượt AI: `/hom_nay` (việc hôm nay), `/sap_toi` (dịch vụ sắp gia hạn), `/chi_tieu`
(chi tiêu tháng), `/thiet_bi` (thiết bị và bảo hành), `/nhac_viec`, `/xoa_lich_su` (xóa lịch sử chat, không xóa dữ liệu),
`/tro_giup`. Alias tiếng Anh: `/today`, `/upcoming`, `/spending`, `/assets`, `/remind`, `/clear`, `/help`.

## Chat với trợ lý qua Telegram
Hệ thống dùng một Bot Telegram chung. Liên kết chat riêng bằng nút Start có mã tại Hồ sơ → Tài khoản liên kết;
`/xac_minh` chỉ xác nhận trạng thái đã liên kết. Thêm nhóm nhận tin ở Hồ sơ → Thông báo. Trong nhóm: bot phản hồi
khi được nhắc tên/trả lời hoặc mọi tin nếu quyền thực tế cho phép; số tiền có thể bị ẩn. Mỗi người chỉ dùng quyền
và dữ liệu của tài khoản đã liên kết của mình, không thao tác dữ liệu chủ nhóm. Câu hỏi lựa chọn hiện nút bấm
inline gắn với người hỏi; câu hỏi nhập tự do có thể trả lời bằng tin nhắn.

## Trạng thái kết nối Telegram

Hướng dẫn đăng ký và liên kết Bot chung còn lại sau tải trang. Bấm gửi thử chỉ xếp hàng; giao diện theo dõi riêng đã gửi/thất bại. Bot xác nhận vào đúng chat vừa liên kết. Không tạo Bot token riêng cho từng tài khoản.


## Liên kết và quyền người gửi trong nhóm

Vào Hồ sơ → Tài khoản liên kết → Telegram để liên kết chat riêng và bấm Start xác minh. Mỗi Telegram ID chỉ gắn một tài khoản. Trong nhóm, Trợ lý dùng quyền và dữ liệu cá nhân của chính người gửi đã liên kết, không dùng dữ liệu của chủ phòng. Chưa liên kết hoặc thiếu quyền Trợ lý thì cần xác minh/cấp quyền trước. Bot trả lời đang xử lý ngay và sửa tin thành kết quả. Kiểm quyền bot ở phần nhóm Telegram; nhận mọi tin cần quyền gửi và đọc mọi tin.
Khi chat cần nhập tự do, bot gửi câu hỏi mới có ô trả lời riêng (`ForceReply`) và dọn tin “đang xử lý” sau khi gửi thành công. Trả lời thông thường cập nhật chính tin trạng thái. Trong nhóm, chỉ người gửi yêu cầu được bấm lựa chọn dành cho mình.
