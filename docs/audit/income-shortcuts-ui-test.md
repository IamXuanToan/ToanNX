# Thu nhập — form và shortcut Nền tảng (30/11/2026)

## Lỗi và cách sửa

- Form tạo từng truyền lại toàn bộ mặc định vào `useForm.values` sau khi tiền tệ tải xong, với ngày nhận tạo lại khi render. Đã bỏ reset ngầm; chỉ điền tiền tệ gốc vào ô đang trống, giữ nháp và ngày nhận.
- Đổi snake_case của lỗi API về field FE; bổ sung validate tiền/tỷ giá lớn hơn 0, thuế 0–99.99%, ngày hợp lệ và nhánh số gốc tùy chọn của giao dịch ngân hàng đã khóa. Tỷ giá tay đang ẩn khi dùng tiền gốc không cản lưu.
- Không chuyển chuỗi tiền/tỷ giá qua Number khi nạp bản ghi hoặc gửi form; common NumberInput dùng onStringChange. Ngày tra tỷ giá/mốc thuế theo ngày đang chọn thay vì ngày UTC.
- Sửa tên nền tảng đang chọn không đặt lại tiền tệ của nháp. Sau thêm nền tảng thành công, remount form tạo trống; tránh thao tác thêm tiếp cập nhật lại ID đã tạo trước đó.
- Shortcut Nền tảng chỉ giữ Tên/Mã/Tiền tệ/Màu; tái dùng form, giữ sửa inline check/X, bỏ trạng thái/ghi chú/quy tắc nền. Chọn dữ liệu DB theo quyền đọc, không đợi owner. Lỗi tiền tệ mặc định trong popup được ánh xạ camelCase.
- Giao diện giữ Clean/token xanh/Light-Dark, tiêu đề ngắn trên mobile, thời điểm nhận không có nút xóa giá trị bắt buộc, khấu trừ tay dùng đủ chiều rộng cột phụ. Xem trước có trạng thái tải/lỗi, không coi tỷ giá đang thiếu là kết quả quy đổi 0. Đã xử lý chữ đơn cuối dòng trong hướng dẫn bằng text-pretty.
- Không đổi API, model, permission hoặc thêm dependency. Cập nhật common catalog, tài liệu chức năng/module và tri thức Trợ lý; không thay tool AI vì contract nghiệp vụ giữ nguyên.

## Kiểm chứng

- **582 test frontend liên quan đạt**: state/schema Thu nhập, shortcut Nền tảng, retry quy tắc, inline manager, common input, scope Portal, i18n và quy ước code. Test quy tắc cũ tìm nút tiếng Anh Close đã được sửa để chọn đúng nút đóng header hiện tại.
- Sau khi rút gọn card/hướng dẫn lặp trong popup, đã kiểm lại nhóm test Nền tảng và TypeScript/lint, chụp lại popup desktop/mobile; không tràn ngang và danh sách dễ thấy hơn.
- **15 test backend đạt** bằng PostgreSQL local `postgres`, `--reuse-db`: API Thu nhập, nền tảng/màu, bulk-delete và mốc thuế. Bao phủ giữ owner của khoản thu khi dùng danh mục người khác, scope theo owner/manage_all, tiền ngân hàng đã khóa, tiền tệ tắt, tỷ giá thiếu, 401/403 và lỗi mốc thuế.
- ESLint, TypeScript và định dạng phần sửa đạt. Không thay backend/schema API nên không cần sinh lại API types.
- Playwright trên trang local: thêm hai nền tảng liên tiếp trả hai ID khác nhau, form thêm trống lại sau thành công; sửa inline trả tên mới, đóng popup giữ nội dung/ghi chú/số tiền của Thu nhập. Thao tác thêm đầu tiên chỉ có một toast thành công.
- Tạo khoản thu thật: 100000 VND, khấu trừ tay 5%, đúng platform_id. Response 201; reload giữ nền tảng. Sau kiểm đã xóa khoản thu và hai nền tảng QA (204), không xóa dữ liệu có sẵn.
- Mở/đóng popup trả focus đúng nút `+`. Giả lập API tỷ giá lỗi 503 trên browser, hiển thị hướng dẫn và chuyển nhập tay hoạt động; không gọi Vietcombank thật trong lượt này. Màn tiếng Anh mở được. Các lượt tương tác không có pageerror; lượt CRUD thật không có API lỗi.
- Chụp và xem 375/768/1440px, Light/Dark, tiếng Anh, khấu trừ tay và tỷ giá tay; không tràn ngang. Ảnh/log local tại `.playwright-cli/income-*`. Dữ liệu trên ảnh thao tác là QA, không phải khoản thu thật của người dùng.
- Probe đã chạy: P1 tương phản Studio 4.20:1 thuộc shell hiện hữu; chữ nhỏ của sidebar/mobile cũng ngoài form. Cảnh báo so mép ô với nút là select đi cùng nút `+`, card dùng token hệ thống. Không kết luận toàn bộ probe đạt. Chữ đơn cuối dòng mới trong hướng dẫn form đã sửa.

Phạm vi gồm form Thu nhập và caller shortcut Nền tảng; đây không phải lượt reviewcode/audit toàn bộ shortcode hệ thống. Phiên đăng nhập test được dọn sau khi hoàn tất.

## Điều chỉnh theo yêu cầu sau kiểm thử

Người dùng yêu cầu bỏ shortcut Nền tảng vì tài nguyên có nhiều cấu hình. Đã bỏ component/hook/type và mode form dành riêng cho popup; Thu nhập dùng SelectField có search và dữ liệu DB. Trang Nền tảng quản lý đầy đủ. Các kết quả CRUD popup ở trên là bằng chứng của phiên bản trước khi điều chỉnh; bản cuối không còn popup này. Quy chuẩn shortcut chỉ 2–3 trường đã đồng bộ rule và skill.
