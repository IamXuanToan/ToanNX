# Thiết bị — danh mục DB và giao diện (30/11/2026)

## Thay đổi

- `WorkspaceOptionSelect` chỉ liệt kê bản ghi đã lưu DB. Enum chỉ cung cấp ý nghĩa nghiệp vụ; giá trị cũ chưa có bản ghi chỉ hiện làm placeholder, không tự thêm vào lựa chọn hoặc tạo DB khi mở màn hình.
- Lưu shortcut chờ API trả ID; chọn, sửa và xóa cập nhật đúng tham chiếu. Áp dụng ở common dùng cho thiết bị, dịch vụ và két sắt.
- Migration `0020_seed_asset_catalogs` bổ sung 25 mục mặc định còn thiếu cho phân loại, trạng thái, kênh mua và bảo hành. Không phục hồi mục đã xóa hoặc ghi đè mục đã chỉnh sửa/tắt; chạy lại không tạo trùng.
- Form tạo thiết bị tự chọn các tham chiếu mặc định từ DB. Khi dữ liệu tiền tệ/danh mục tải lại, nội dung người dùng đang nhập được giữ nguyên. Lỗi API của trường tham chiếu được đặt tại ô chọn tương ứng.
- Chia nội dung chính thành định danh và mua hàng/chi phí; cột phụ gồm bảo hành và chứng từ riêng tư. Điều chỉnh độ rộng trường bảo hành, tiêu đề mobile, ngày mua bắt buộc và xử lý số tiền bằng chuỗi.
- Cập nhật quy tắc DB-only, danh mục common, tài liệu module/chức năng, i18n và tri thức Trợ lý. Không đổi contract API hoặc thêm dependency.

## Kiểm chứng

- 573 test frontend liên quan đạt; sau chỉnh nội dung hiển thị, 10 test i18n/state/danh mục đạt. ESLint, TypeScript và định dạng các file sửa đạt.
- Ruff kiểm migration và test mới đạt. Migration đã áp dụng trên DB local; `makemigrations --check` không phát sinh thay đổi.
- Playwright kiểm trang thật: danh sách phân loại có đúng 9 bản ghi như API, không có lựa chọn enum được chèn ngoài DB.
- Thêm hãng qua shortcut, sửa tên ngay trên dòng, tải lại vẫn có bản ghi đã sửa. Nháp tên thiết bị được giữ sau thao tác danh mục. Tạo thiết bị thật và đọc lại xác nhận đủ 5 tham chiếu DB. Bản ghi kiểm thử được xóa sau khi kiểm chứng.
- API tạo danh mục trả `401` khi chưa đăng nhập và `403` với tài khoản không có quyền tạo.
- Chụp và xem giao diện desktop 1440px, mobile 375px, tablet 768px, Light/Dark và tiếng Anh. Không phát hiện tràn ngang mobile; lượt kiểm tra tương tác không ghi nhận pageerror hoặc API lỗi.
- Probe UI tự động đã chạy. Một số cảnh báo thuộc shell hiện hữu hoặc cách probe đánh giá nhóm select/nút; không kết luận toàn bộ probe đạt. Nút xóa nhỏ của ngày mua bắt buộc được bỏ; bố cục form được kiểm trực tiếp qua ảnh.
- Đồng bộ tri thức Portal local bằng `sync_assistant_knowledge --no-embed`; đồng bộ rule và kiểm tra parity.

## Phần chưa kiểm được

Lượt đầu dừng vì xác thực tài khoản `postgress` thất bại. Đã chạy lại ngày 30/11/2026 bằng tài khoản local `postgres` theo yêu cầu: `test_asset_catalog_seed.py` đạt (1 test), sau đó tiếp tục đạt trong nhóm 9 test Két sắt/danh mục. Dùng `--reuse-db`, không đổi mật khẩu và không dùng DB cloud.

Ảnh và script kiểm chứng nằm tại `.playwright-cli/asset-*`; đây là dữ liệu kiểm thử local, không đưa phiên đăng nhập vào mã nguồn.
