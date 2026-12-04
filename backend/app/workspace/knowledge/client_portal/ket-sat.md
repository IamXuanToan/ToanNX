# Két sắt bí mật (VaultItem) — /ca-nhan/ket-sat

## Két sắt là gì
Nơi lưu mật khẩu, mã PIN, tài khoản ngân hàng hay email của riêng người dùng, mã hóa AES-256. Danh sách chỉ hiện 4 ký tự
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

Phân loại chỉ lấy bản ghi đã lưu DB; sáu mẫu Máy chủ / SSH, API Key, Tài khoản, Đoạn mã / Khóa, Cấu hình ENV và Khác được seed một lần. Không ghép enum thành mục giả hoặc khôi phục mục người dùng đã xóa. Form tạo mới chọn Tài khoản qua ID danh mục khi còn hoạt động; bản ghi cũ giữ nguyên phân loại.

Form gồm Thông tin bí mật và Phân loại & Ghi chú. Nhãn thêm bằng Enter hoặc dấu phẩy. Ghi chú chỉ dùng cho thông tin gợi nhớ, không chứa mật khẩu/khóa. Khi sửa, bỏ trống giá trị bí mật để giữ nguyên; API xem thông thường không trả bản rõ, giải mã cần quyền riêng và ghi nhật ký. Nội dung bí mật nhận tối đa 10000 ký tự theo API.
