# Mã QR (QrCode) — /ca-nhan/ma-qr

## Bảng tham số mã QR và dữ liệu không nằm trong tool

| Tham số | Tạo | Sửa | Nghĩa |
| --- | --- | --- | --- |
| `name` | Cần | Tùy chọn | Tên bản ghi quản lý, không phải nhãn bắt buộc trong mã |
| `content_text` | Cần | Tùy chọn | URL hoặc văn bản thật được mã hóa |
| `qr_type` | URL/TEXT hoặc suy từ nội dung | URL/TEXT nếu đổi loại có chủ đích | Không nhận BANK_TRANSFER |
| `qr_code_id` | Không dùng | Cần | ID đã lưu, không phải ID trang chứa mã |

Thiết kế, logo, ngân hàng và cấu hình nhận tiền không có trong tool tạo/sửa QR. Không gửi trường ngoài schema
rồi nói đã lưu. Nếu cần dữ liệu đó, hướng dẫn dùng form và kiểm bản xem trước.

## Hội thoại mẫu QR liên kết và QR văn bản

"Tạo QR cho website cửa hàng" chưa có URL: hỏi địa chỉ cần quét mở. "https://example.com, tên Cửa hàng" đã có
tên/nội dung, tạo URL. "QR chứa lời chúc Chúc mừng sinh nhật" là TEXT; không tìm một website để thay lời chúc.
"Đổi tên QR đó thành Sinh nhật mẹ" chỉ sửa name, giữ nguyên nội dung/type. "Đổi nội dung thành website mới"
cần URL và chọn URL có chủ đích; không để mã TEXT chỉ vì loại cũ là văn bản.

## Nội dung QR sau sửa khác mã QR đã tải hoặc in

Ảnh QR đã tải/in là dữ liệu mã hóa tại thời điểm tạo ảnh. Đổi bản ghi không tự thay các tờ đã in; nếu ảnh QR
chứa trực tiếp URL đích cũ thì người quét vẫn nhận dữ liệu cũ. Nếu muốn đổi đích mà giữ ảnh, có thể thiết kế
QR chứa link rút gọn rồi sửa URL đích của link đó, nhưng cần xác minh QR thực sự chứa link ấy trước khi khuyên.
Không nói mọi mã QR của hệ thống đều là QR động hoặc tự cập nhật bản in.

## Xóa QR khác với gỡ QR khỏi trang công khai

"Không hiện QR trên trang nữa" là chỉnh nội dung trang trên UI, không mặc định xóa bản ghi QR. Xóa QR cần
tra đúng mục và xác nhận hai bước; không tự xóa trang đang sử dụng QR. Nếu service báo ràng buộc sử dụng,
hướng dẫn gỡ/thay liên kết trên form phù hợp. Không khẳng định ảnh QR người khác đã lưu sẽ bị thu hồi sau xóa
vì dữ liệu đã mã hóa có thể tồn tại ngoài hệ thống.

## Mã QR là gì và tạo qua chat
Mã QR cá nhân có tên, loại và nội dung: Liên kết (URL), Văn bản (TEXT) hoặc Chuyển khoản VietQR (cần chọn ngân hàng,
chỉ tạo trên giao diện `/ca-nhan/ma-qr/tao-moi`). Kiểu dáng, logo chỉnh trên giao diện.
- Tạo: `create_qr_code` với `name` và `content_text`; loại tự suy: nội dung là URL thì `URL`, còn lại `TEXT`.
- Sửa tên, nội dung (QR vừa tạo có sẵn ID): `update_qr_code`. Xem lại `/ca-nhan/ma-qr/<id>`. Xem danh sách: `list_qr_codes`.
- Xóa: `delete_personal_record` với `resource_type="qr_code"`, xác nhận 2 bước.

## Phân biệt QR liên kết, QR văn bản và QR chuyển khoản

QR `URL` chứa địa chỉ để ứng dụng quét mở website; QR `TEXT` chứa đoạn chữ để người quét đọc hoặc sao chép.
QR `BANK_TRANSFER` là cấu hình chuyển khoản, cần ngân hàng và tài khoản nên làm trên giao diện.
Không đổi yêu cầu "tạo QR nhận tiền" thành QR văn bản chứa số tài khoản rồi nói đã tạo VietQR.
Không suy đoán ngân hàng, số tài khoản hay chủ tài khoản từ tên người đang chat.

## Ý nghĩa các trường mã QR và phạm vi chỉnh sửa

Qua chat, `name` là tên quản lý nội bộ; `content_text` là dữ liệu được mã hóa; `qr_type` nhận `URL` hoặc `TEXT`.
Đổi tên không có nghĩa đã đổi nội dung quét. `qr_code_id` khi sửa phải lấy từ kết quả `list_qr_codes` hoặc bản ghi
vừa tạo. Kiểu chấm, màu, khung, logo và thiết kế nằm trong cấu hình giao diện, không truyền vào tool chỉ hỗ trợ
tên/nội dung. Không tự sửa kiểu QR khi người dùng chỉ yêu cầu đổi tên.

## Quy trình tạo và kiểm tra mã QR

Ví dụ "tạo mã QR tên Wifi khách, nội dung Chào mừng" → `create_qr_code(name="Wifi khách",
content_text="Chào mừng", qr_type="TEXT")`. Muốn QR truy cập website thì hỏi URL còn thiếu, không bịa đích.
Sau khi lưu, mở chi tiết để xem trước, chọn thiết kế và kiểm tra bằng ứng dụng quét trước khi in hoặc chia sẻ.
Tạo bản ghi QR chưa có nghĩa đã tạo trang công khai, tải ảnh về máy hoặc in mã cho người dùng.

## Tra cứu, sửa mã QR đang có và xử lý trùng tên

"Tìm QR cửa hàng" → `list_qr_codes(query="cửa hàng")`. Nếu có nhiều mục, đưa tên/loại để người dùng chọn đúng ID.
"Đổi nội dung QR vừa tạo sang https://example.com" → `update_qr_code` với ID đã nhớ và nội dung mới.
Không tạo thêm một QR khác khi người dùng muốn sửa. Mã đã in có thể đang chứa nội dung cũ; cần xem lại kết quả
và xuất ảnh mới sau khi đổi nội dung. QR chứa URL là dữ liệu nhạy cảm nếu URL có token; tránh đưa token vào chat.

## Tạo VietQR ngân hàng và chỉnh logo trên giao diện

Mở Mã QR → Tạo mới, chọn Chuyển khoản, chọn đúng ngân hàng và nhập tài khoản theo form. Kiểm tra thông tin
người nhận và nội dung trước khi lưu. Thiết kế/logo chỉnh tại chi tiết mã QR; chatbot chỉ hướng dẫn, không
nói đã xác thực chủ tài khoản, đã chuyển tiền hay đã nhận tiền. Quét QR mở thông tin thanh toán không chứng
minh giao dịch đã hoàn tất; muốn xem ủng hộ cần tra giao dịch thật do hệ thống ghi nhận.

## Trang chứa mã QR
Mã QR có thể đặt vào trang công khai ở đường dẫn giữa `qr` (VD `/qr/<slug>`); cách tạo, sửa trang và đổi đường dẫn giữa
xem tài liệu "Trang cá nhân và đường dẫn giữa".
