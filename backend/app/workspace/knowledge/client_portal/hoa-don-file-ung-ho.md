# Hóa đơn, thư viện file, giao dịch ủng hộ, lần thanh toán dịch vụ, nền tảng

## Bảng chọn đúng resource của công cụ chung

| Resource | Bản ghi đại diện | Sửa qua chat |
| --- | --- | --- |
| invoice | Chứng từ/hóa đơn nội bộ | Field của InvoiceUpdateValidateSerializer |
| platform | Danh mục nguồn thu | Field serializer nền tảng, không phải giao dịch |
| file | Metadata file đã tải | Tên, alt, thư mục theo serializer |
| donation | Giao dịch ủng hộ đã ghi nhận | Chỉ is_hidden |
| subscription_payment | Một lần thanh toán dịch vụ | Không sửa; tạo bằng renew_subscription |
| invoice_type/subscription_provider/workspace_option | Danh mục theo loại | Tên, trạng thái, thứ tự và trường riêng được khai |
| page_path | Đường dẫn giữa đang hoạt động | Chỉ đọc danh mục |
| page_feedback/email_template | Góp ý/mẫu email | Theo hướng dẫn góp ý/mẫu email, không lẫn với chứng từ |

## Bảng trường hóa đơn dùng khi cập nhật

| Field | Ý nghĩa |
| --- | --- |
| `doc_type`, `doc_type_ref_id` | Loại chứng từ/mã danh mục đã xác minh |
| `number`, `issuer`, `issuer_tax_code` | Số chứng từ, bên phát hành, mã số thuế |
| `issued_on`, `period_from`, `period_to` | Ngày lập và kỳ chứng từ, không phải ngày nhận tiền |
| `original_amount`, `original_tax_amount` | Tổng tiền và tiền thuế theo nguyên tệ |
| `currency_id`, `rate_source`, `exchange_rate` | ID tiền tệ, API/MANUAL, tỷ giá hợp lệ |
| `platform_id`, `income_ids` | Nguồn thu và tập giao dịch được liên kết |
| `attachment_ids`, `note` | Tập chứng từ file và ghi chú |

Các trường amount/tax_amount VND do server tính; không dùng chúng thay original_amount khi sửa.

## Hội thoại mẫu sửa hóa đơn đã tìm thấy

"Hóa đơn Viettel số 123 sai ngày, sửa thành 05/11/2026" → tìm invoice theo số/bên phát hành, chọn đúng ID,
gửi fields={issued_on: "2026-11-05"}. Không gửi lại số tiền hoặc attachment_ids đang không cần đổi.
Nếu có hai chứng từ số 123 của hai bên khác nhau, hỏi chọn; không lấy mục mới nhất mặc định. "Thay file hóa
đơn" cần upload/chọn file trên UI; không tự tạo Attachment từ tên file được nói trong chat.

## Hóa đơn thuế trong ứng dụng không phải tư vấn nghĩa vụ thuế

Thuế trên chứng từ hoặc khoản thu là thông tin đã nhập/được hệ thống tính theo cấu hình, không chứng minh
người dùng đã khai, đã nộp hoặc được miễn thuế. Không dùng một chứng từ để tự quyết loại tờ khai hay hạn nộp.
Xuất báo cáo hiện có thực hiện trên UI theo kỳ/bộ lọc; upload template kê khai thuế Word/Excel theo từng năm
không phải khả năng đang có của tool chung. Nếu chưa có chức năng, nói rõ và không tạo file giả.

## Hội thoại mẫu tìm file và xử lý tên trùng

"Đổi tên hợp đồng thành hop-dong-moi.pdf" → list_my_records file theo từ khóa, đưa tên/loại/dung lượng/thời điểm
trả về để phân biệt nếu nhiều file. Chỉ đổi original_name của ID đã chọn. "Xóa bản cũ" cần xác định mục cũ,
không xóa mọi file trùng từ "hợp đồng". Danh sách không có nội dung OCR nên chưa được khẳng định hợp đồng
của khách nào hoặc giá trị bao nhiêu chỉ dựa trên tên.

## Danh sách 15 bản ghi và tổng số không cùng ý nghĩa

Tool chung trả tối đa 15 mục theo thứ tự từng resource, không phải luôn "15 mục mới nhất": hóa đơn theo ngày
lập, danh mục theo thứ tự/tên, ủng hộ theo ngày nhận, thanh toán theo ngày trả. Dùng total_count đúng theo
phạm vi truy vấn; không đếm items để thay tổng khi còn dữ liệu. Không suy tổng số trong kỳ nếu tool chỉ tìm
từ khóa. Muốn lọc nhiều điều kiện hoặc xem đủ dữ liệu, mở danh sách Portal tương ứng.

## Tool chung cho dữ liệu cá nhân không có tool riêng
Các loại dữ liệu dưới đây dùng chung hai tool, chọn loại bằng `resource`:
- Xem/tìm: `list_my_records(resource=..., query="từ khóa")`, tối đa 15 bản ghi theo thứ tự của resource, chỉ trong phạm vi được phép.
- Sửa: `update_my_record(resource=..., record_id=..., fields={...})`; chỉ gửi trường cần đổi, dữ liệu được kiểm như
  khi sửa trên giao diện. Sửa xong có link xem lại và bản ghi được nhớ để sửa tiếp.
- Xóa: `delete_personal_record(resource_type=..., record_id=...)`, xác nhận 2 bước.
Giá trị `resource`: `invoice` (hóa đơn/chứng từ), `platform` (nền tảng thu nhập), `file` (file trong thư viện),
`donation` (giao dịch ủng hộ), `subscription_payment` (lần thanh toán dịch vụ), `page_path` (đường dẫn giữa, chỉ xem).
Ngoài ra có `invoice_type`, `subscription_provider`, `workspace_option` (danh mục), `page_feedback` (góp ý),
`email_template` (mẫu email cá nhân, chỉ xem). Enum của tool luôn là nguồn chính xác về loại được hỗ trợ.
`query` chỉ tìm từ khóa trong các trường được khai báo, không phải bộ lọc ngày/số tiền/trạng thái tự do.
Không dùng kết quả tối đa 15 mục để khẳng định tổng số trong kỳ; báo cáo chi tiết và lọc đầy đủ làm trên giao diện.

## Hóa đơn và chứng từ — /ca-nhan/tai-chinh/hoa-don
Hóa đơn lưu loại chứng từ, số, bên phát hành, mã số thuế, ngày lập, kỳ, số tiền, thuế và file chứng từ (riêng tư).
- "Hóa đơn tháng này của Viettel" → `list_my_records(resource="invoice", query="Viettel")`.
- "Sửa số hóa đơn đó thành 0012345", "đổi ngày lập sang 05/11" → `update_my_record(resource="invoice", fields={"number":
  "0012345"})` hoặc `fields={"issued_on": "YYYY-MM-DD"}`.
- Tạo hóa đơn bắt buộc tải file chứng từ nên **làm trên giao diện** `/ca-nhan/tai-chinh/hoa-don/tao-moi`; trợ lý hướng
  dẫn mở trang đó, không bịa hóa đơn.
- Xóa: `delete_personal_record(resource_type="invoice")`.

## Trường hóa đơn, số tiền nguyên tệ và ngày chứng từ

Sửa hóa đơn bằng `update_my_record(resource="invoice", record_id=..., fields={...})`. `number` là số chứng từ,
`issuer` là đơn vị phát hành, `issuer_tax_code` là mã số thuế; `issued_on` là ngày lập, khác kỳ
`period_from`/`period_to`. `original_amount` là tổng tiền nguyên tệ, `original_tax_amount` là tiền thuế nguyên tệ.
Không gửi `amount`/`tax_amount` đọc được từ danh sách như trường sửa; tiền quy đổi do server tính.

## Sửa liên kết file và thu nhập trên hóa đơn

`attachment_ids` là danh sách file chứng từ thực sự đã tải; gửi danh sách sẽ đồng bộ lại liên kết, không phải
thêm nối một file. `income_ids` cũng là danh sách liên kết thay thế; chỉ dùng ID đã xác minh và ý định rõ ràng.
Không gửi các danh sách này khi chỉ đổi số hóa đơn vì có thể làm mất liên kết cũ. Upload/chọn chứng từ mới
thực hiện trên form; chatbot không tạo UUID file hoặc nói đã đọc nội dung PDF khi chỉ có metadata.

## Tìm hóa đơn theo từ khóa và lọc kỳ trên giao diện

`list_my_records(resource="invoice", query=...)` tìm số hóa đơn, đơn vị phát hành, mã số thuế, ghi chú.
"Hóa đơn Viettel tháng này" có thể tìm Viettel nhưng tool không tự lọc tháng; phải kiểm `issued_on` và nêu
giới hạn danh sách, hướng dẫn lọc trên Portal nếu cần đủ kỳ. Không thêm trường giả `month`/`status` vào tool.
Lưu hóa đơn nội bộ không có nghĩa đã nộp tờ khai, phát hành hóa đơn điện tử hoặc được cơ quan thuế chấp nhận.

## Nền tảng thu nhập — /ca-nhan/tai-chinh/nen-tang
- Tạo: `create_finance_platform`; danh sách: `list_finance_platforms`.
- "Đổi tên nền tảng Shopee thành Shopee Affiliate", "tắt nền tảng TikTok" → `update_my_record(resource="platform",
  fields={"name": ...})` / `fields={"is_active": false}`.
- Xóa: `delete_personal_record(resource_type="platform")`; nền tảng đang có khoản thu thì nên tắt thay vì xóa.

## Thư viện file — /ca-nhan/thu-vien
File người dùng đã tải lên (ảnh, PDF, chứng từ...). File công khai (ảnh đại diện, ảnh trang) và riêng tư (chứng từ,
hóa đơn) giữ nguyên chế độ; trợ lý không đổi chế độ hiển thị và không đưa đường dẫn lưu trữ của file riêng tư.
- "Tìm file hợp đồng" → `list_my_records(resource="file", query="hợp đồng")`.
- "Đổi tên file đó thành hop-dong-2026.pdf", "thêm mô tả ảnh" → `update_my_record(resource="file", fields={
  "original_name": ...})` / `fields={"alt_text": ...}`.
- Tải file mới làm trên giao diện. Xóa: `delete_personal_record(resource_type="file")` (vào thùng rác).

## Đổi tên file, mô tả ảnh và thư mục

`original_name` đổi tên hiển thị, không chuyển đổi định dạng hoặc sửa nội dung file. `alt_text` là văn bản thay
thế cho ảnh, không phải OCR hay bản tóm tắt đã trích xuất. `folder_id` chỉ dùng ID thư mục có sẵn được xác minh;
`null` đưa về chưa phân loại. Chat không có công cụ duyệt/tạo thư mục riêng nên mở thư viện nếu chưa biết ID.
Không tự đổi đuôi PDF sang XLSX rồi nói đã chuyển file thành Excel.

## File riêng tư, thùng rác và tải nội dung

Danh sách file chỉ trả metadata được phép: tên, loại nội dung, dung lượng, quyền hiển thị, thời điểm tạo.
Không suy nội dung hợp đồng từ tên file, không đưa URL storage riêng tư cho người dùng. Truy cập file riêng tư
đi qua endpoint nội dung được hệ thống kiểm quyền. Xóa qua chat cần xác nhận, không phải hủy vật lý tức thì;
khôi phục/xóa vĩnh viễn thao tác trên thư viện theo quyền, không hứa khôi phục bằng tool chưa có.

## Giao dịch ủng hộ — /ca-nhan/quyen-gop
Trang nhận ủng hộ tạo tại `/ca-nhan/trang`: chọn Donate, nhập lời ngỏ, lời cảm ơn, tiền tố và lời nhắn chuyển khoản mặc định ngay khi tạo. Tiền tố mặc định là `donate`, có thể đổi hoặc xóa trống; các đoạn chữ hướng dẫn, nhãn số tiền và lời nhắn cũng tùy chỉnh trong nội dung Donate. Trang đã tạo tiếp tục sửa được các nội dung này. Không cần sửa bằng webhook hoặc tạo lại trang. Nội dung QR và nút sao chép được chuẩn hóa không dấu, tối đa 30 ký tự.
Giao dịch ủng hộ đến tự động từ SePay (chuyển khoản), gồm người ủng hộ, số tiền, lời nhắn, thời điểm nhận.
- "Ai ủng hộ tôi gần đây" → `list_my_records(resource="donation")`.
- "Ẩn bình luận của người đó", "hiện lại lời nhắn" → `update_my_record(resource="donation", fields={"is_hidden":
  true})` / `false`. Chỉ ẩn/hiện được; không tạo, không sửa số tiền, không xóa giao dịch.

## Ẩn lời nhắn ủng hộ khác với thay đổi giao dịch ngân hàng

`is_hidden=true` ẩn bình luận/lời nhắn theo chức năng hiển thị, không hoàn tiền hoặc xóa lịch sử nhận tiền.
Không sửa `amount`, `received_at`, người gửi hay nội dung gốc của giao dịch bằng tool chung.
Tạo trang Donate hoặc hiện QR nhận tiền chưa chứng minh đã nhận khoản ủng hộ. Khi khách báo đã chuyển mà chưa
thấy, hướng dẫn kiểm tra giao dịch/SePay trên UI; không tự tạo giao dịch để làm khớp lời nói.

## Lần thanh toán dịch vụ — /ca-nhan/gia-han
Mỗi lần gia hạn dịch vụ định kỳ (tên miền, hosting, VPS...) lưu ngày trả, kỳ từ–đến và số tiền.
- "Tôi đã trả tiền hosting mấy lần", "lịch sử gia hạn tên miền" → `list_my_records(resource="subscription_payment",
  query="hosting")`.
- Ghi lần thanh toán mới: `renew_subscription` (không qua tool chung). Xóa lần ghi nhầm:
  `delete_personal_record(resource_type="subscription_payment")`.

## Đọc kỳ thanh toán dịch vụ và xóa lần ghi nhầm

`paid_on` là ngày ghi nhận đã trả; `period_from`/`period_to` là kỳ được thanh toán; `amount_vnd` là giá trị quy đổi.
Tool chung chỉ đọc SubscriptionPayment, không sửa trực tiếp. Muốn ghi lần mới dùng `renew_subscription` sau
khi xác định dịch vụ. Xóa lần ghi nhầm cần hai bước; không khẳng định sẽ tự hoàn tiền hoặc tự khôi phục ngày
gia hạn cũ nếu kết quả server không nói vậy. Xem lại hạn trên dịch vụ sau khi thay đổi lịch sử.

## Loại hóa đơn
Loại chứng từ có danh mục dùng chung theo quyền CRUD và nút CRUD tại ô chọn, mã nền không đổi sau tạo. Công cụ chung nhận tài nguyên `invoice_type` để xem/sửa tên, trạng thái; loại đang dùng không xóa trực tiếp.

Danh mục có shortcut chung chỉ một icon `+` cạnh ô chọn. Bấm mở một màn danh sách có thêm/sửa trực tiếp; trong danh sách có Sửa/Xóa từng dòng theo quyền. Tạo xong chọn mục mới, sửa/xóa mục khác không thay mục đang chọn của form cha.

Danh mục shortcode là danh mục dùng chung toàn hệ thống, ai có quyền CRUD tương ứng thì thao tác, không chia phạm vi cá nhân/hệ thống. Các bản ghi nghiệp vụ gắn danh mục vẫn riêng theo owner. Ô thêm/sửa và nút chung một hàng khi đủ chỗ; lưu xong giữ popup và focus về ô tên.
