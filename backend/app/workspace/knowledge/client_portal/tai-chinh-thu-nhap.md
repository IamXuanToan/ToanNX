# Tài chính: Thu nhập và Nền tảng — /ca-nhan/tai-chinh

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

Danh mục có shortcut chung chỉ một icon `+` cạnh ô chọn. Bấm mở một màn danh sách có thêm/sửa trực tiếp; trong danh sách có Sửa/Xóa từng dòng theo quyền. Tạo xong chọn mục mới, sửa/xóa mục khác không thay mục đang chọn của form cha.

Nền tảng và Quy tắc phân loại đều có shortcut một icon `+`, một màn thêm/sửa ngay trên danh sách, Sửa/Xóa từng dòng. Quy tắc nháp khi chưa tạo nền tảng vẫn được lưu cùng nền tảng; có thể thử regex. Bật/tắt quy tắc trong form sửa, xóa phải xác nhận.

Danh mục shortcode là danh mục dùng chung toàn hệ thống, ai có quyền CRUD tương ứng thì thao tác, không chia phạm vi cá nhân/hệ thống. Các bản ghi nghiệp vụ gắn danh mục vẫn riêng theo owner. Ô thêm/sửa và nút chung một hàng khi đủ chỗ; lưu xong giữ popup và focus về ô tên.

## Form thêm Thu nhập

Ngày nhận, nền tảng, tiền tệ, số tiền, nội dung và ghi chú ở cột chính; cột phụ xem trước quy đổi và khấu trừ. Số tiền phải lớn hơn 0. Ngoại tệ chọn tỷ giá tự động hoặc nhập tay lớn hơn 0; nếu chưa lấy được tỷ giá thì hiện hướng dẫn nhập tay. Số xem trước là ước tính, kết quả chính thức do máy chủ tính khi lưu. Nhập khấu trừ tay theo chứng từ, tỷ lệ từ 0 đến 99,99%; tiền thuế có thể để trống để tính theo tỷ lệ.

### Nền tảng dùng trang quản lý riêng

Nền tảng có nhiều cấu hình (tiền tệ, trạng thái, ghi chú, quy tắc và mốc thuế), nên form Thu nhập chỉ hiển thị ô chọn có tìm kiếm từ DB, không có nút `+` hoặc popup CRUD. Thêm/sửa nền tảng tại mục Nền tảng trong menu Tài chính. Không ẩn bớt trường để ép thành shortcut; shortcut chỉ cho danh mục đơn giản khoảng 2–3 trường cơ bản. Danh mục vẫn dùng chung theo quyền, khoản thu vẫn riêng theo owner.
