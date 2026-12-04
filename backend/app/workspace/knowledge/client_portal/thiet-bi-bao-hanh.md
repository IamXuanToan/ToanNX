# Thiết bị và Bảo hành (Asset, AssetWarrantyClaim) — /ca-nhan/thiet-bi, /ca-nhan/bao-hanh

## Bảng trường của thiết bị và mối quan hệ danh mục

| Trường | Mô tả |
| --- | --- |
| `name`, `category` | Tên máy và mã loại thiết bị khi tạo |
| `brand`, `model_code` | Hãng và dòng/model, khác số serial |
| `serial_number`, `imei` | Định danh vật lý, nhập từ người dùng/chứng từ |
| `purchase_date`, `purchase_price`, `currency_code` | Ngày mua, giá nguyên tệ, tiền tệ khi tạo |
| `purchase_store` | Nơi bán, khác trung tâm nhận bảo hành |
| `warranty_months`, `warranty_provider`, `warranty_note` | Thời lượng và điều kiện bảo hành |
| `*_ref_id` | ID danh mục đúng loại đã lưu, không phải mã enum tùy ý |
| `notes` | Ghi chú máy; không thay cho triệu chứng của phiếu sửa chữa |

## Bảng trường phiếu bảo hành và sửa chữa

| Tham số | Cách dùng |
| --- | --- |
| `asset_id` hoặc `asset_name` | Xác định thiết bị thuộc người đang chat khi tạo phiếu |
| `issue_description` | Triệu chứng/yêu cầu, cần khi tạo; không tự bịa lỗi máy |
| `claim_type` | WARRANTY/PAID_REPAIR/MAINTENANCE theo loại việc |
| `submitted_date` | Ngày gửi máy khi tạo, không phải ngày hẹn nhận |
| `service_center` | Nơi tiếp nhận, khác cửa hàng mua máy |
| `cost`, `currency_code` | Chi phí nguyên tệ/tiền tệ khi tạo |
| `claim_id`, `status` | ID phiếu và tiến độ khi sửa; không dùng asset_id thay claim_id |

## Hội thoại mẫu thêm máy cũ và bảo hành còn lại

"Thêm iPhone mua tháng trước, giá 12tr, bảo hành 12 tháng" → làm rõ ngày mua nếu chưa đủ ngày cụ thể để tính
hạn đúng; giữ PHONE và giá theo câu đã nói. "Còn bảo hành 6 tháng" không luôn có nghĩa warranty_months=6 kể từ
ngày mua; cần phân biệt tổng thời lượng ban đầu với thời gian còn lại. Không tự tính ngày hết hạn từ ngày
hiện tại khi user đã nêu ngày mua cũ. Hạn chính thức lấy kết quả server sau lưu.

## Hội thoại mẫu máy đang bảo hành và cập nhật phiếu

"Laptop của tôi đang chờ linh kiện" cần tra đúng phiếu trước khi đặt WAITING_PARTS; không chỉ đổi trạng thái
Asset rồi nói đã cập nhật tiến độ phiếu. "Nhận lại máy rồi, sửa hết 500k" cần xác định phiếu để cập nhật
COMPLETED và cost theo ý định rõ; ngày nhận thực tế làm trên form nếu tool không hỗ trợ.
Khi dịch vụ tự cập nhật trạng thái máy theo phiếu, dùng kết quả thực tế, không gọi thêm update_asset để ghi đè ngược.

## Thiết bị đã bán, xóa máy và các phiếu liên quan

"Đã bán điện thoại" thường là đổi status=SOLD, không mặc định xóa. "Máy hỏng" có thể là BROKEN hoặc cần mở
phiếu; hỏi nếu chưa rõ. Xóa máy/phiếu cần xác nhận từng bản ghi; không tự xóa tất cả phiếu vì xóa một máy
hay nói đã khôi phục trạng thái thiết bị khi service chưa trả kết quả. Quản lý đầy đủ quan hệ/chứng từ và
kiểm các ràng buộc xóa trên UI nếu tool trả lỗi bảo vệ dữ liệu.

## Thiết bị là gì
Thiết bị cá nhân: tên, loại (Laptop, Điện thoại, Máy tính bảng, Màn hình, Phụ kiện, Âm thanh, Thiết bị mạng, Máy ảnh,
Khác), hãng, model, serial, IMEI, ngày mua, giá mua (quy đổi VND theo tỷ giá), nơi mua, số tháng bảo hành và ngày hết
hạn bảo hành tự tính. Trạng thái: Đang dùng, Dự phòng, Đang bảo hành, Đang sửa chữa, Đã bán, Đã hỏng.

## Thêm thiết bị qua chat
Tool `create_asset`. Hệ thống hỏi **Loại thiết bị** nếu câu chưa rõ (nói "laptop", "iPhone", "tai nghe" là tự nhận) và
**Số tháng bảo hành**: Không có bảo hành, 6, 12, 24, 36 tháng hoặc gõ "18 tháng". Giá viết tắt `25tr` được hiểu.

## Sửa thiết bị qua chat
`update_asset` với `asset_id` (thiết bị vừa thêm có sẵn ID): đổi tên, giá, ngày mua, số tháng bảo hành, trạng thái (Đang dùng, Dự phòng, Đã bán, Đã hỏng...). VD "đổi giá máy vừa thêm thành 25tr", "đánh dấu iPhone cũ là đã bán". Xem lại tại `/ca-nhan/thiet-bi/<id>`.

## Phiếu bảo hành và sửa chữa
Tool `create_warranty_claim` (chọn thiết bị theo `asset_id` hoặc `asset_name`). Hệ thống hỏi **Loại phiếu** nếu chưa rõ:
Bảo hành, Sửa chữa tính phí, Bảo trì - Vệ sinh. Mở phiếu thì thiết bị chuyển sang Đang bảo hành hoặc Đang sửa chữa; đóng
phiếu (Đã hoàn tất, Từ chối BH, Đã hủy) thì về Đang dùng. Xem: `get_assets_and_warranty`, `list_warranty_claims`.
Sửa: `update_asset`, `update_warranty_claim`. Xóa: `delete_personal_record` (`asset`, `warranty_claim`), xác nhận 2 bước.

## Danh mục tại ô chọn
Hãng, phân loại, trạng thái, kênh mua và loại bảo hành có danh mục dùng chung với nút + quản lý cạnh ô chọn. Tên có thể sửa; mã nghiệp vụ nền được khóa sau tạo. Kênh mua tùy chỉnh phải ánh xạ một trong sáu nhóm có sẵn, không có mã OTHER. Khi phiếu bảo hành tự đổi trạng thái thiết bị, tham chiếu trạng thái tùy chỉnh không còn khớp sẽ được gỡ.

Danh mục có shortcut chung chỉ một icon `+` cạnh ô chọn. Bấm mở một màn danh sách có thêm/sửa trực tiếp; trong danh sách có Sửa/Xóa từng dòng theo quyền. Tạo xong chọn mục mới, sửa/xóa mục khác không thay mục đang chọn của form cha.

Danh mục shortcode là danh mục dùng chung toàn hệ thống, ai có quyền CRUD tương ứng thì thao tác, không chia phạm vi cá nhân/hệ thống. Các bản ghi nghiệp vụ gắn danh mục vẫn riêng theo owner. Ô thêm/sửa và nút chung một hàng khi đủ chỗ; lưu xong giữ popup và focus về ô tên.


## Danh mục thiết bị đã lưu và các khối trong form

Ô chọn chỉ hiển thị danh mục đã lưu DB, không ghép thêm mục enum bên ngoài. Các phân loại/trạng thái/kênh mua/loại bảo hành mẫu được lưu DB; hãng thêm bằng nút +. Thêm/sửa danh mục lưu qua API rồi chọn ID đã lưu; tải lại vẫn giữ mục. Snapshot cũ chưa có FK không được tạo thành danh mục ngầm.
Form Thiết bị chia Định danh, Mua hàng/Ghi chú và Bảo hành/Chứng từ. Khi gặp lỗi danh mục, kiểm thông báo ngay dưới ô chọn tương ứng. Danh mục dùng chung không làm thay đổi quyền xem/sửa thiết bị cá nhân.

## Trường định danh thiết bị và thông tin mua hàng

`name` là tên gợi nhớ; `brand` là hãng; `model_code` là dòng máy; `serial_number` là số sê-ri, khác `imei` của
thiết bị di động. Không lấy model làm serial hoặc tự đoán IMEI. `purchase_date` là ngày mua, `purchase_price`
là giá nguyên tệ, `currency_code` xác định tiền tệ; giá VND và hạn bảo hành do server tính. Khi thêm thiết bị cũ,
chưa rõ ngày mua thì hỏi người dùng thay vì mặc nhiên bảo hành bắt đầu hôm nay.

## Hạn bảo hành thiết bị và bảo hành linh kiện sửa chữa

`warranty_months` là số tháng bảo hành thiết bị, 0 là không có; `warranty_provider` là đơn vị bảo hành,
`warranty_note` là điều kiện/ghi chú. Hạn trả máy của phiếu sửa chữa khác hạn bảo hành thiết bị và khác hạn
bảo hành linh kiện sau sửa. Không dùng một ngày cho cả ba khái niệm. Tool sửa thiết bị không có `purchase_date`
hoặc `imei`; các thông tin ngoài schema sửa trên form, không gửi âm thầm rồi nói đã đổi.

## Tạo phiếu bảo hành phải gắn đúng thiết bị

"Laptop bị chai pin, gửi bảo hành" → tra `get_assets_and_warranty(query="laptop")`, chọn đúng thiết bị rồi
`create_warranty_claim(asset_id=..., issue_description=..., claim_type="WARRANTY")` khi loại phiếu đã rõ.
Nếu người dùng nói sửa tính phí thì PAID_REPAIR; vệ sinh/bảo trì là MAINTENANCE. Nhiều laptop phải hỏi chọn.
Không tạo thiết bị mới chỉ để mở phiếu cho thiết bị đang có và không coi đã tạo phiếu là trung tâm đã nhận máy.

## Tiến độ phiếu bảo hành, chờ linh kiện và hoàn tất

`update_warranty_claim` nhận `claim_id`, `status`, `issue_description`, `service_center`, `cost`.
SUBMITTED là đã gửi, INSPECTING đang kiểm tra, WAITING_PARTS chờ linh kiện; COMPLETED hoàn tất, REJECTED từ chối,
CANCELLED đã hủy. Chỉ chuyển trạng thái đúng điều người dùng xác nhận. Chi phí `cost` là khoản phát sinh,
không phải giá mua thiết bị. Ngày hẹn trả/thực trả, chứng từ và ghi chú xử lý chi tiết nhập trên form nếu tool
không có tham số tương ứng.

## Ví dụ tra cứu thiết bị và phiếu sửa chữa

"Máy nào đang sửa" dùng `get_assets_and_warranty(status="IN_REPAIR")` nếu mã này có trong schema.
"Phiếu sửa iPhone của tôi" dùng `list_warranty_claims(query="iPhone")`; tool chỉ nhận từ khóa, không có bộ lọc
trạng thái tùy ý. Không tìm thấy theo một tên chưa chứng minh không có thiết bị hoặc phiếu. Xem serial, tên,
mã phiếu và kết quả thực tế trước khi đổi/xóa. Muốn xem đủ danh sách hoặc đính kèm hóa đơn, mở Portal.
