# Tài chính: Thu nhập và Nền tảng — /ca-nhan/tai-chinh

## Bảng trường khi ghi nhanh thu nhập qua chatbot

| Tham số | Nghĩa | Điều kiện sử dụng |
| --- | --- | --- |
| `amount` | Số tiền nguyên tệ, dạng số hoặc 200k/1tr5 | Phải lớn hơn 0, không phải tiền thuế |
| `currency_code` | Mã tiền tệ như VND/USD | Không suy đơn vị từ nền tảng nước ngoài |
| `received_date` | Ngày nhận tiền YYYY-MM-DD | Mặc định hôm nay theo server khi không nói |
| `platform_name`, `platform_id` | Nguồn thu hoặc ID đã tra được | Không bịa ID, không gửi hai lựa chọn mâu thuẫn |
| `content` | Nội dung khoản thu | Không biến tên nền tảng thành nội dung duy nhất nếu user đã nêu nội dung |
| `note` | Ghi chú thêm khi tạo | Tool sửa nhanh không nhận trường note |
| `allow_unclassified` | Cho phép ghi chưa phân loại | Chỉ dùng khi người dùng đồng ý phương án này |

## Bảng trường khi sửa khoản thu đã ghi

`update_finance_income` yêu cầu `income_id`; các trường thay đổi hỗ trợ `amount`, `platform_name`,
`received_date`, `content`. Tool này không có `platform_id`, `currency_code`, `note`, tỷ giá hay tham số thuế.
"Sửa 200k thành 250k" chỉ gửi amount; "đổi ngày nhận" chỉ gửi received_date khi đã rõ ngày. Nếu người dùng
yêu cầu đổi tiền tệ/khấu trừ, mở form khoản thu để chỉnh đầy đủ, không coi amount=250 là 250 USD khi bản ghi đang VND.

## Hội thoại mẫu thu nhập có tên nền tảng chưa rõ

"Nhận 500k từ aff" → nhận diện số tiền, tìm nguồn trong danh sách được phép. Nếu tool trả nhiều nền tảng gần
giống hoặc needs_clarification, hỏi bằng tên thật để chọn; "cái thứ hai" chỉ chọn trong danh sách vừa hỏi.
"Chưa phân loại cũng được" cho phép ghi chưa phân loại; "tạo Affiliate mới" là ý định tạo nền tảng riêng rồi
mới ghi thu theo ID kết quả. Không tự tạo cả hai lựa chọn và không ghi thêm khoản thu mỗi lần người dùng chọn nguồn.

## Các tham số báo cáo thu nhập phối hợp thế nào

`days` là N ngày gần nhất đến hôm nay; `from_date`/`to_date` là khoảng ngày cụ thể; `month`/`year` là kỳ dương.
Chọn một cách biểu đạt kỳ, không gửi tất cả với giá trị xung đột. `platform_name` lọc nguồn trước khi tổng hợp.
Chỉ có year là cả năm; có month và year là tháng đó. Nếu hỏi "tháng trước", tính tháng/năm từ ngày server,
nhất là tháng 1 phải lùi về tháng 12 năm trước. Trả rõ kỳ và đơn vị VND trong câu kết quả.

## Hội thoại mẫu báo cáo nhiều nền tảng và so sánh kỳ

"Tháng này YouTube nhận bao nhiêu, so với tháng trước?" → gọi báo cáo cho từng kỳ với cùng bộ lọc nền tảng.
Không lấy tổng mọi nền tảng rồi gọi là YouTube, không so một tháng đầy đủ với 7 ngày gần nhất mà không nói rõ.
Nếu kỳ trước bằng 0 thì nêu chênh lệch tiền, không chia cho 0 để tạo phần trăm tăng trưởng. Khi kết quả không
có dữ liệu hoặc thiếu quyền, giải thích đúng nguyên nhân thay vì tự ước lượng doanh thu.

## Nền tảng thu nhập, quy tắc phân loại và khóa phân loại

Platform là danh mục nguồn thu, khác Income là giao dịch. Regex/quy tắc giúp nhận diện nguồn theo nội dung trên
giao diện nền tảng; không coi mọi giao dịch nhắc "Shopee" đều thuộc nền tảng đó nếu server đã phân loại khác.
`create_finance_platform` nhận tên, mã, tiền tệ, mô tả; cấu hình thuế suất/quy tắc chi tiết làm trên form.
Sửa danh mục qua tool chung theo serializer đang công bố, không tự gửi một regex hoặc thuế suất vào create_finance_income.

## Thu nhập và nền tảng là gì
Khoản thu (Income) ghi số tiền, ngày nhận, nội dung và nền tảng nguồn thu (Platform, VD Affiliate Shopee, YouTube).
Báo cáo tháng ở `/ca-nhan/tai-chinh/bao-cao`, hóa đơn ở `/ca-nhan/tai-chinh/hoa-don`, kết nối SePay ở
`/ca-nhan/tai-chinh/ket-noi-sepay` (cấu hình trên giao diện, không qua chat).

## Ghi thu nhập nhanh qua chat
Tool `create_finance_income` với `amount`, `platform_name`, `content`. Viết tắt: `30k` = 30.000đ, `1tr5` hoặc `1.5m` =
1.500.000đ, `200k` = 200.000đ. Ví dụ "tiền afff 30k", "nhận 500k youtube". Tên nền tảng khớp gần đúng; không rõ thì hệ
thống trả `needs_clarification`, khi đó hỏi chọn nền tảng có sẵn hoặc tạo mới bằng `create_finance_platform`. Ngày nhận
mặc định hôm nay nếu người dùng không nói.

## Sửa khoản thu vừa ghi
"sửa khoản vừa ghi thành 35k", "đổi nền tảng thành YouTube", "đổi ngày nhận sang hôm qua" → `update_finance_income` với ID khoản thu vừa ghi. Xem lại `/ca-nhan/tai-chinh/thu-nhap/<id>`.

## Xem dòng tiền và báo cáo thu nhập
Câu hỏi kiểu "tôi kiếm được bao nhiêu tuần này", "thu về bao nhiêu", "doanh thu tháng này", "tiền vào mấy ngày qua".
- Dòng tiền N ngày gần nhất: `get_finance_income_summary` với `days` (VD "dòng tiền 5 ngày").
- Theo khoảng ngày `from_date`..`to_date` hoặc theo tháng, năm và nền tảng.
- Danh sách nền tảng: `list_finance_platforms`. Sửa khoản thu: `update_finance_income`.
- Xóa khoản thu: `delete_personal_record` với `resource_type="income"`, xác nhận 2 bước.

## Báo cáo và xuất tệp

Trang Báo cáo có biểu đồ theo tháng toàn chiều ngang, bảng chi tiết và nút Xuất Excel / Xuất Word theo đúng kỳ và bộ lọc đang chọn. Excel có sẵn 3 sheet tổng quan, theo tháng, giao dịch; Word định dạng A4 ngang và đầu bảng lặp. Portal luôn dùng dữ liệu cá nhân kể cả tài khoản Admin. Giao dịch chưa rõ số tiền để trống, không tính vào tổng. Giới hạn 10.000 dòng Excel, 1.000 dòng Word; thu hẹp bộ lọc khi quá giới hạn.

Nền tảng dùng trang quản lý riêng; quy tắc phân loại cấu hình trong form nền tảng, có thử regex.
Quy tắc nháp khi chưa tạo nền tảng được lưu cùng nền tảng; xóa cần xác nhận.

Danh mục shortcode là danh mục dùng chung toàn hệ thống, ai có quyền CRUD tương ứng thì thao tác, không chia phạm vi cá nhân/hệ thống. Các bản ghi nghiệp vụ gắn danh mục vẫn riêng theo owner. Ô thêm/sửa và nút chung một hàng khi đủ chỗ; lưu xong giữ popup và focus về ô tên.

## Form thêm Thu nhập

Ngày nhận, nền tảng, tiền tệ, số tiền, nội dung và ghi chú ở cột chính; cột phụ xem trước quy đổi và khấu trừ. Số tiền phải lớn hơn 0. Ngoại tệ chọn tỷ giá tự động hoặc nhập tay lớn hơn 0; nếu chưa lấy được tỷ giá thì hiện hướng dẫn nhập tay. Số xem trước là ước tính, kết quả chính thức do máy chủ tính khi lưu. Nhập khấu trừ tay theo chứng từ, tỷ lệ từ 0 đến 99,99%; tiền thuế có thể để trống để tính theo tỷ lệ.

## Nền tảng dùng trang quản lý riêng

Nền tảng có nhiều cấu hình (tiền tệ, trạng thái, ghi chú, quy tắc và mốc thuế), nên form Thu nhập chỉ hiển thị ô chọn có tìm kiếm từ DB, không có nút `+` hoặc popup CRUD. Thêm/sửa nền tảng tại mục Nền tảng trong menu Tài chính. Không ẩn bớt trường để ép thành shortcut; shortcut chỉ cho danh mục đơn giản khoảng 2–3 trường cơ bản. Danh mục vẫn dùng chung theo quyền, khoản thu vẫn riêng theo owner.

## Nguyên tệ, tiền quy đổi và thuế khấu trừ của khoản thu

`amount` của tool tạo là tiền người dùng nhập theo `currency_code`; server lưu nguyên tệ và tính giá trị VND.
Tiền thuế/khấu trừ khác tiền nhận và khác tỷ giá. Không tự coi 100 USD là 100 VND, không dùng tỷ giá nhớ từ chat.
Nếu không có tỷ giá hợp lệ thì hướng dẫn nhập trên form; tool tạo không có tham số tỷ giá thủ công hay tỷ lệ
khấu trừ. Báo cáo dùng số chính thức server trả, không tính nghĩa vụ thuế pháp lý từ dữ liệu ước lượng.

## Nền tảng mơ hồ và thu nhập chưa phân loại

`platform_id` phải lấy từ dữ liệu hệ thống; `platform_name` hỗ trợ tên người dùng nói. Nếu có nhiều tên gần giống
thì hỏi chọn, không tự lấy mục đầu. Nếu không khớp, hỏi chọn/tạo nền tảng hoặc ghi chưa phân loại khi người dùng
đồng ý (`allow_unclassified`). Không tự tạo nền tảng mới cho mọi lỗi gõ. Nền tảng trên UI có thể dùng chung theo
quyền, chatbot vẫn chỉ thao tác phạm vi cá nhân được code cho phép.

## Chọn đúng kỳ báo cáo thu nhập, tuần này và ngày gần đây

`get_finance_income_summary(days=7)` là 7 ngày gần nhất gồm hôm nay, không mặc nhiên là tuần lịch từ thứ Hai.
"Tuần này" cần khoảng `from_date`..`to_date` theo ngày server; "tháng 11 năm 2026" dùng `month=11, year=2026`.
"Năm 2026" dùng năm, không tự thêm một tháng nếu muốn cả năm. Không gửi đồng thời days và khoảng ngày khác ý
vì nhánh days được ưu tiên. Trả rõ khoảng báo cáo để người dùng kiểm tra.

## Tổng thu nhập khác danh sách giao dịch mẫu

Báo cáo có tổng tiền, thuế, số giao dịch và phân nhóm/ngày theo kiểu truy vấn. Danh sách chi tiết có thể giới hạn;
không cộng vài dòng hiển thị rồi thay tổng server. `platform_name` là bộ lọc nguồn thu của báo cáo, không phải
yêu cầu tạo nền tảng. Nhiều nền tảng khớp hoặc tên chưa rõ thì hỏi lại trước khi gán ý nghĩa cho kết quả.
Không có khoản thu trong kỳ chỉ nói kỳ đó chưa có dữ liệu phù hợp.

## Sửa khoản thu, ghi chú và cấu hình SePay

`update_finance_income` nhận ID, số tiền, nền tảng theo tên, ngày nhận, nội dung; không nhận mọi field của Income.
Ghi chú chi tiết, tiền tệ/tỷ giá/khấu trừ và quy tắc phân loại chỉnh trên form khi schema không hỗ trợ.
Kết nối SePay và nhập token thực hiện trên giao diện, không yêu cầu token trong chat. Chat chỉ đọc các giao dịch
đã được hệ thống ghi nhận, không khẳng định số dư ngân hàng hoặc đồng bộ SePay đã thành công khi chưa có chứng cứ.
