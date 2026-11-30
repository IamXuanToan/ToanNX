# Cài đặt hệ thống và tài khoản liên kết

## Cài đặt nội bộ

`/vi/quan-tri/he-thong/cai-dat` là một màn duy nhất gồm trạng thái/vận hành bot Telegram và bảng tham số.
Các cờ đăng nhập Google/GitHub được xem/sửa ngay trong bảng, không có tab hoặc thẻ chỉnh sửa trùng.
Link cũ `?tab=parameters`, `?tab=auth`, `?tab=telegram` tự bỏ `tab`; vẫn giữ `profile=open`,
`profileTab` và toàn bộ bộ lọc bảng. Cài đặt nội bộ không được xóa đơn/xóa lô, kể cả Admin.

## Hồ sơ → Tài khoản liên kết

Popup Hồ sơ và trang `/ca-nhan/ho-so` hiển thị Google, GitHub, Telegram trong cùng một danh sách card.
Telegram dùng cùng bố cục icon, tên, trạng thái, thông tin tài khoản và nút Liên kết/Hủy liên kết;
không lồng thêm danh sách nơi nhận, nhóm, nút gửi thử hay một khu vực riêng.

Liên kết Telegram vẫn phải xác minh bằng mã Start ngắn hạn. Khi chờ, hướng dẫn mở Telegram/Start,
nút Xác minh và Hủy nằm ngay trong card. Bot chưa cấu hình hoặc đang tải thì không cho bắt đầu liên kết.
Hủy liên kết cần xác nhận; thất bại giữ lại trạng thái và thông báo lỗi, thành công cập nhật query chung.
Trạng thái/lỗi và liên kết hết hạn được hiển thị tại card. Không thay quyền CRUD hoặc phạm vi `mine=true`.

Nhóm nhận tin và tùy chọn sự kiện vẫn nằm ở tab Thông báo. Telegram là định danh cho Trợ lý và nơi nhận tin,
không được mô tả như một phương thức đăng nhập OAuth.


## Hồ sơ → Thông báo

Kênh nhận gồm thẻ trình duyệt (icon, mô tả ngắn, trạng thái Đã bật/Chưa bật/Đang bị chặn) và nhóm Telegram
(icon local, nút Thêm nhóm tại tiêu đề, trạng thái rỗng ngắn). Quyền trình duyệt bị chặn thì hiển thị hướng dẫn
mở cài đặt trang, không đặt nút bật bị khóa cạnh mô tả. Danh sách thiết bị vẫn hiện khi có dữ liệu.

Sự kiện chia theo chức năng bằng Accordion nhiều cụm, cụm đầu mở mặc định, có số lượng sự kiện.
Không tìm kiếm, lọc hoặc phân trang; gồm cả sự kiện kỹ thuật được gắn nhãn. Nháp được giữ khi cụm unmount.
Mỗi kênh có checkbox và nhãn bấm được; mobile xuống thành lưới hai cột, không cần cuộn ngang bảng.
Không thay quyền, khóa sự kiện lỗi trong app, tập kênh khả dụng hoặc API lưu toàn bộ tùy chọn.
Gỡ nhóm Telegram cần xác nhận; lỗi giữ hộp xác nhận và dữ liệu, thành công mới đóng.
### Telegram và câu hỏi nhập tự do

Trả lời thông thường sửa chính tin “đang xử lý”. Khi cần `ForceReply`, Telegram chỉ cho gắn bàn phím này lúc gửi tin mới: service gửi câu hỏi mới và chỉ xóa tin trạng thái cũ sau khi gửi thành công. Nếu gửi thất bại, không xóa tin trạng thái. Callback nhóm dùng dữ liệu nút có ID người gửi yêu cầu; tài khoản khác bấm bị từ chối trước khi chạy chat/tool.
