# Két sắt bí mật (VaultItem) — /ca-nhan/ket-sat

## Bảng trường két sắt và cách giữ bí mật khi sửa

| Trường | Nội dung nên đặt | Không đặt vào đây |
| --- | --- | --- |
| `title` | Tên gợi nhớ như Gmail công việc | Mật khẩu hoặc token |
| `username` | Tên đăng nhập dịch vụ | Mã bí mật thay cho secret |
| `secret` | Giá trị bí mật cần mã hóa | Nội dung do AI tự đoán |
| `url` | Website dịch vụ liên quan | URL giả hoặc URL chứa bí mật khi không cần |
| `notes` | Hướng dẫn gợi nhớ không bí mật | Bản sao mật khẩu/khóa |
| `category`, `category_ref_id` | Mã phân loại hoặc ID đã lưu | Giá trị bí mật hoặc ID đoán |
| `vault_item_id` | ID mục cần sửa | ID người dùng/hội thoại |

## Hội thoại mẫu danh sách tài khoản và yêu cầu giải mã

"Tôi lưu những tài khoản Gmail nào?" → list_vault_items, chỉ thông tin nhận diện. "Cho xem mật khẩu Gmail"
khi có hai mục Công việc/Cá nhân → hỏi chọn tên trước, chưa reveal. Người dùng chọn Công việc thì dùng ID
đúng mục để reveal theo quyền. Không giải mã cả hai để người dùng tự tìm. Nếu không có quyền reveal, dừng và
giải thích quyền riêng này; không lấy dữ liệu bí mật qua tool chung hoặc lịch sử chat như đường vòng.

## Hội thoại mẫu thêm mục và cập nhật bí mật

"Lưu tài khoản GitHub công việc" chưa có secret nên chưa tạo xong. Yêu cầu giá trị cần lưu theo luồng bí mật,
không cần hỏi mật khẩu đăng nhập hệ thống. "Đổi username mục vừa lưu thành an.dev" chỉ sửa username trên ID
đã nhớ; không gửi secret rỗng để xóa hoặc thay. "Cập nhật secret mới" chỉ ghi khi người dùng cung cấp và đã
chọn đúng mục. Xác nhận tên mục, không lặp lại giá trị bí mật trong lời tóm tắt.

## Phạm vi mã hóa và dữ liệu đã xuất ra ngoài két sắt

Mã hóa bảo vệ giá trị lưu trong hệ thống; không biến tin nhắn đã gửi, ảnh chụp hoặc clipboard thành dữ liệu
được bảo vệ tự động. Giải mã là thao tác có kiểm quyền/nhật ký; không khẳng định không ai có thể nhìn thấy
bí mật sau khi người dùng chủ động sao chép/chia sẻ. Chat không xoay API key tại nhà cung cấp hoặc thu hồi
phiên đăng nhập ngoài hệ thống; cập nhật két sắt chỉ cập nhật bản lưu của người dùng.

## Két sắt là gì
Nơi lưu mật khẩu, mã PIN, tài khoản ngân hàng hay email của riêng người dùng, mã hóa bằng SecretCipher/Fernet. Danh sách chỉ hiện 4 ký tự
cuối; giải mã cần quyền `vault_item.reveal` và được ghi nhật ký.

## Dùng két sắt qua chat
- Xem danh sách (không lộ bí mật): `list_vault_items`. "Danh sách tài khoản trong két sắt của tôi" là yêu cầu hợp lệ.
- Xem mã bí mật một mục: `reveal_vault_secret`; nếu nhiều mục khớp từ khóa, hỏi lại đúng mục trước khi giải mã.
- Thêm, sửa: `create_vault_item` (tiêu đề + mã bí mật người dùng gõ), `update_vault_item`.
- Sửa mục vừa thêm ("đổi tên đăng nhập", "cập nhật mật khẩu mới"): `update_vault_item` với ID vừa thao tác. Xem lại `/ca-nhan/ket-sat/<id>`.
- Xóa: `delete_personal_record` với `resource_type="vault_item"`, xác nhận 2 bước.
- Không nhắc lại mã bí mật trong nhóm Telegram; ở nhóm, dữ liệu riêng tư gửi qua tin nhắn riêng nếu bật.

## Phân loại dùng chung
Phân loại có nút CRUD ngay cạnh ô chọn; tên tùy chỉnh ánh xạ sang mã nghiệp vụ cũ. Không đưa nội dung bí mật vào danh mục. Tắt danh mục vẫn giữ tên trên bản ghi cũ; thay thế có kiểm quyền cập nhật két sắt.

Danh mục có shortcut chung chỉ một icon `+` cạnh ô chọn. Bấm mở một màn danh sách có thêm/sửa trực tiếp; trong danh sách có Sửa/Xóa từng dòng theo quyền. Tạo xong chọn mục mới, sửa/xóa mục khác không thay mục đang chọn của form cha.

Danh mục shortcode là danh mục dùng chung toàn hệ thống, ai có quyền CRUD tương ứng thì thao tác, không chia phạm vi cá nhân/hệ thống. Các bản ghi nghiệp vụ gắn danh mục vẫn riêng theo owner. Ô thêm/sửa và nút chung một hàng khi đủ chỗ; lưu xong giữ popup và focus về ô tên.

## Mẫu phân loại két sắt và dữ liệu đã lưu

Phân loại chỉ lấy bản ghi đã lưu DB; sáu mẫu Máy chủ / SSH, API Key, Tài khoản, Đoạn mã / Khóa, Cấu hình ENV và Khác được seed một lần. Không ghép enum thành mục giả hoặc khôi phục mục người dùng đã xóa. Form tạo mới chọn Tài khoản qua ID danh mục khi còn hoạt động; bản ghi cũ giữ nguyên phân loại.

## Form két sắt, nhãn và ghi chú

Form gồm Thông tin bí mật và Phân loại & Ghi chú. Nhãn thêm bằng Enter hoặc dấu phẩy. Ghi chú chỉ dùng cho thông tin gợi nhớ, không chứa mật khẩu/khóa. Khi sửa, bỏ trống giá trị bí mật để giữ nguyên; API xem thông thường không trả bản rõ, giải mã cần quyền riêng và ghi nhật ký. Nội dung bí mật nhận tối đa 10000 ký tự theo API.

## Tên mục, tài khoản, URL và giá trị bí mật

`title` là tên gợi nhớ như Gmail công việc; `username` là tên đăng nhập; `url` là địa chỉ dịch vụ;
`secret` mới là giá trị cần mã hóa. `notes` chỉ chứa hướng dẫn gợi nhớ, không đặt bản sao mật khẩu/API key vào
ghi chú hay tên mục. Tên tài khoản trong két sắt là tài khoản dịch vụ người dùng lưu, khác yêu cầu quản trị
"liệt kê tài khoản người dùng hệ thống" vốn bị từ chối.

## Xem danh sách két sắt không đồng nghĩa giải mã

`list_vault_items` trả thông tin nhận diện đã che bí mật; không suy giá trị từ bốn ký tự cuối.
"Tôi có những tài khoản Gmail nào" chỉ cần danh sách. "Cho xem mật khẩu Gmail công việc" cần xác định đúng
mục rồi `reveal_vault_secret` với ID thật và quyền giải mã. Có quyền xem danh sách chưa có quyền reveal.
Không tự giải mã tất cả mục khi người dùng chỉ hỏi một mục hoặc hỏi tổng số.

## Thêm và đổi mật khẩu trong két sắt qua hội thoại

`create_vault_item` cần tiêu đề và bí mật người dùng chủ động cung cấp; không tự sinh một giá trị đoán được.
`update_vault_item` sửa ID đã tra cứu, chỉ gửi trường cần đổi. Không truyền `secret` khi chỉ đổi tên/tài khoản;
bỏ trống bí mật giữ nguyên theo luồng sửa. Sau lưu, xác nhận tên mục và link xem lại, không nhắc lại bí mật
trong tóm tắt. Việc đổi giá trị lưu trong két sắt không đổi mật khẩu thực tế ở Gmail, ngân hàng hoặc website ngoài.

## Phân loại két sắt và thông tin nhạy cảm trong Telegram

`category_ref_id` trỏ danh mục đã lưu; `category` là mã phân loại, không phải nơi chứa mật khẩu.
Không tự bịa ID hoặc đổi danh mục dùng chung để đổi riêng một mục. Nhóm Telegram có giới hạn riêng tư theo
chính sách và quyền người gửi; không đưa bí mật vào tin nhóm, kể cả người hỏi là Admin. Hướng dẫn dùng chat
riêng đã liên kết hoặc giao diện Két sắt khi thao tác riêng tư bị chặn, không khẳng định đã gửi riêng khi chưa gửi.
