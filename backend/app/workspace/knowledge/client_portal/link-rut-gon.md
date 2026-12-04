# Link rút gọn (ShortLink) — /ca-nhan/link-rut-gon

## Bảng tham số tạo và sửa link rút gọn

| Tham số | Khi dùng | Tránh nhầm |
| --- | --- | --- |
| `destination_url` | URL website đích | Không phải địa chỉ link ngắn |
| `name`, `description` | Tên quản lý và mô tả | Sửa tên không tự đổi slug |
| `slug` | Phần sau /s/ trên URL ngắn | Giữ hoa/thường, kiểm trùng không phân biệt |
| `auto_redirect_seconds` | null chờ bấm; 1 chuyển ngay; 2–60 đếm ngược | Không phải số ngày sử dụng |
| `password` | Bỏ qua để giữ, rỗng để gỡ, mới để đổi | Không đọc lại mật khẩu cũ |
| `expires_at` | Hạn link; null khi sửa để bỏ hạn | Ngày hết hạn khác thời gian đếm ngược |
| `status` | ACTIVE/INACTIVE khi sửa | Không tự đổi khi chỉ sửa mô tả |
| `short_link_id` | Bắt buộc để sửa mục đã có | Không tự dùng slug làm UUID |

## Hội thoại mẫu link rút gọn còn thiếu lựa chọn

"Rút gọn link này https://example.com" mới có URL đích. Hệ thống gợi ý slug còn trống và hỏi chế độ mở/mật khẩu
khi chưa rõ. "5 giây" trả lời chế độ mở thì lưu auto_redirect_seconds=5; không coi là ngày hết hạn.
"Không mật khẩu" đặt chuỗi rỗng, không cần hỏi mật khẩu nữa. Nếu URL sai hoặc slug trùng, giữ những lựa chọn
đã hợp lệ, chỉ hỏi URL/slug cần sửa. Chưa có kết quả lưu thành công thì không nói đã rút gọn xong.

## Hội thoại mẫu giữ ngữ cảnh link và đổi địa chỉ đích

"Đổi link vừa tạo sang https://example.org" sửa destination_url trên ID đã nhớ, không tạo ShortLink mới.
"Đổi cái đuôi thành ToanToChill" đổi slug, giữ URL đích. Nếu nhiều link được nhắc tới mà không rõ "cái đó"
là mục nào, đưa tên/slug để người dùng chọn. Sau sửa, chỉ chia sẻ public URL do server trả; không tự ép slug
về chữ thường hoặc đổi domain theo ví dụ trong tài liệu.

## Số lượt truy cập link không phải số người thanh toán

Các bộ đếm truy cập mô tả hoạt động link được hệ thống ghi nhận, không chứng minh người vào đã mua hàng,
đọc hết nội dung hay chuyển tiền. Không cộng lượt click thành số khách hàng mới. Tool danh sách không phải
log từng khách; nếu người dùng muốn biểu đồ/lịch sử đầy đủ, hướng dẫn mở chi tiết link theo dữ liệu có sẵn.
Không tự xác định danh tính người truy cập hoặc đưa IP không có trong kết quả được phép đọc.

## Link rút gọn là gì
Đường dẫn ngắn dạng `<tên miền hệ thống>/s/<slug>` chuyển tới URL đích, có thống kê lượt truy cập, số người vào và lần
truy cập gần nhất. Slug giữ chữ hoa/thường đã nhập, nhưng kiểm trùng và tra cứu không phân biệt hoa thường;
slug đã dùng (kể cả link đã xóa) không dùng lại được.

## Tạo link rút gọn qua chat
Tool `create_short_link`. Hệ thống tự gợi ý slug đẹp còn trống (từ tên miền đích, VD `facebook`, `my-facebook`) rồi hỏi:
1. **Kiểu mở**: Chờ bấm nút (trang trung gian, người xem bấm mới chuyển), Chuyển ngay (1 giây), Đếm ngược 3, 5, 10 giây
   (tối đa 60 giây).
2. **Mật khẩu**: Không đặt hoặc Đặt mật khẩu (người dùng gõ mật khẩu; tin nhắn được che khỏi lịch sử).
Đặt ngày hết hạn khi người dùng nói rõ ("hết hạn 31/12"). Kết quả luôn là link thật do hệ thống trả, kèm nút Sao chép và
Mở link; trợ lý không tự viết lại tên miền.

## Xem, sửa, tạm tắt link rút gọn
Câu thường gặp: "đổi slug link vừa tạo thành fb-toan", "đặt mật khẩu cho link đó", "tạm tắt link facebook", "đổi đích sang trang khác". Link vừa tạo có sẵn ID trong hội thoại → `update_short_link` với ID đó. Kết quả luôn có link rút gọn thật + "Xem chi tiết" `/ca-nhan/link-rut-gon/<id>`.
- Xem danh sách: `list_short_links`.
- Sửa tên, slug, URL đích, kiểu mở, mật khẩu, hết hạn: `update_short_link`.
- Tạm tắt hoặc bật lại: `update_short_link` với `status` = `INACTIVE` hoặc `ACTIVE`.
- Xóa: `delete_personal_record` với `resource_type="short_link"`, xác nhận 2 bước.

## Các trường của link rút gọn có ý nghĩa khác nhau

`name` là tên để quản lý; `slug` là phần định danh trên URL ngắn; `destination_url` là địa chỉ người xem sẽ đến;
`description` là mô tả. Đổi tên không đổi slug, đổi slug không đổi URL đích. `auto_redirect_seconds=null` là chờ
người xem bấm, `1` là chuyển ngay, số 2–60 là đếm ngược. Đây là giây chuyển hướng, không phải thời gian hết hạn.
Chỉ dùng URL được server chấp nhận, không tự rút gọn bằng cách ghép tên miền và slug dự đoán.

## Mật khẩu link rút gọn và ngày hết hạn

`password` không gửi khi giữ nguyên; chuỗi rỗng khi người dùng yêu cầu bỏ mật khẩu; giá trị mới khi muốn đặt lại.
Không lấy mật khẩu đăng nhập hệ thống làm mật khẩu link. `expires_at` chỉ đặt khi đã rõ ngày; khi sửa có thể
gửi `null` để bỏ hạn. Có mật khẩu không bảo đảm nội dung website đích riêng tư vì URL đích có cơ chế truy cập riêng.
Không đọc hoặc nhắc lại mật khẩu cũ; nếu cần đổi thì yêu cầu giá trị mới qua luồng nhập bí mật.

## Tạm tắt link khác với hết hạn và xóa

`status="INACTIVE"` tạm ngừng link, `ACTIVE` bật lại theo điều kiện hợp lệ. Link còn có thể bị chặn vì hết hạn
hoặc chưa nhập đúng mật khẩu; không kết luận bật ACTIVE là đã hết mọi lỗi. Xóa cần xác nhận riêng, không dùng
thay tạm tắt. Sau khi đổi slug, địa chỉ đã chia sẻ trước đó có thể không còn là địa chỉ hiện tại; trả URL mới
từ server và nhắc người dùng cập nhật nơi đã chia sẻ nếu cần.

## Ví dụ luồng tạo link và sửa tiếp

"Rút gọn https://example.com, chờ bấm nút, không mật khẩu" đã rõ hai lựa chọn chính; giữ nguyên chúng khi tạo.
"Đổi link đó sang website mới" dùng `update_short_link(short_link_id=..., destination_url=...)`, hỏi URL nếu thiếu.
"Link đó không vào được" trước hết tìm đúng link, đối chiếu trạng thái/hạn/mật khẩu theo kết quả có sẵn;
không tạo link mới để che lỗi và không khẳng định đã truy cập được website đích nếu chưa có bằng chứng.
