# Trang cá nhân (Page) và đường dẫn giữa (PagePath) — /ca-nhan/trang

## Địa chỉ công khai của trang gồm đường dẫn giữa và slug
Trang cá nhân công khai tại `toannx.com/<đường dẫn giữa>/<slug>`. Ví dụ trang slug `ToanToChill` ở đường dẫn giữa `p`
có địa chỉ `/p/ToanToChill`; chuyển sang đường dẫn giữa `kp` thì địa chỉ thành `/kp/ToanToChill`. Đường dẫn giữa có
sẵn sau khi cài đặt (seed): `p` (Trang — giới thiệu, link-in-bio) và `qr` (Trang chứa mã QR). Slug giữ nguyên chữ
hoa/thường người dùng gõ; mỗi đường dẫn giữa không có hai trang trùng slug (không phân biệt hoa thường).

## Đổi đường dẫn giữa của trang, ví dụ "đổi đường dẫn giữa sang kp"
1. Xác định trang: trang vừa thao tác (khối "BẢN GHI VỪA THAO TÁC") hoặc tra `list_pages` theo tên.
2. Gọi `update_page(page_id=..., path_segment="kp")`.
3. Nếu hệ thống báo chưa có đường dẫn giữa `kp`:
   - Người dùng đã nói "nếu chưa có thì tạo", "tự tạo luôn" → gọi lại ngay với `create_path_if_missing=true`.
   - Người dùng chưa nói → hỏi "Chưa có đường dẫn giữa kp, bạn có muốn tạo mới không?" rồi mới gọi lại.
4. Trả lời kèm địa chỉ mới (`public_url` trong kết quả) và link xem lại trang.
Đường dẫn giữa đang tắt thì không chuyển trang vào được; báo người dùng chọn đường dẫn khác (xem bằng
`list_my_records(resource="page_path")`).

## Đường dẫn giữa là danh mục dùng chung, quyền tạo theo vai trò
Đường dẫn giữa không thuộc riêng ai: tạo một lần, mọi trang của mọi người dùng chung. Trợ lý chỉ tự tạo khi tài khoản
có quyền tạo đường dẫn giữa (quản trị viên có sẵn); không có quyền thì báo nhờ quản trị viên tạo hoặc chọn đường dẫn có
sẵn. Trợ lý không sửa, không tắt, không xóa đường dẫn giữa (việc quản trị). Segment hợp lệ: 1–32 ký tự chữ thường a-z,
số 0-9 và dấu `-`; không trùng đoạn dành riêng của site (VD `quan-tri`, `admin`, `api`, `ca-nhan`).

## Tạo trang mới qua chat
`create_page(title=..., slug=...)` luôn tạo **bản nháp** ở đường dẫn giữa mặc định `p`. Người dùng muốn trang ở đường
dẫn khác ("tạo trang Giới thiệu ở /kp") thì truyền thêm `path_segment="kp"` (và `create_path_if_missing=true` nếu người
dùng đồng ý tạo khi chưa có). Nội dung, giao diện, ảnh đại diện, ảnh bìa và mẫu (template) soạn trên giao diện
`/ca-nhan/trang/<id>`.

## Sửa trang: tiêu đề, slug, mô tả, trạng thái
`update_page(page_id=..., ...)` đổi được: `title`, `slug`, `description`, `status` (`DRAFT` Bản nháp, `PUBLISHED` Công
khai, `UNPUBLISHED` Ngừng công khai) và `path_segment`. "Công khai trang đó" → `status="PUBLISHED"`; "ẩn trang", "gỡ
trang" → `status="UNPUBLISHED"` (không xóa). Xem danh sách: `list_pages`; trang lâu chưa cập nhật:
`get_stale_projects`. Xóa: `delete_personal_record(resource_type="page")`, xác nhận 2 bước.

Ô chọn Đường dẫn giữa chỉ có một icon `+` mở Thêm/Danh sách bằng common. Dùng form đường dẫn đầy đủ; danh sách có Sửa/Xóa theo quyền. Đường dẫn còn trang không được xóa. Tạo xong tự chọn đường dẫn mới và giữ dữ liệu trang đang nhập.

## Chỉnh giao diện Hồ sơ năng lực trên Portal
Mở trang → Sửa → Giao diện. **Nền trang** gộp chọn bộ màu có sẵn, sáng/tối/theo hệ thống, màu nhấn,
màu chữ, màu nền và nền trơn/chuyển sắc/ảnh/họa tiết. Các tab còn lại là **Đầu trang**, **Thẻ & Hiệu ứng**,
**Chữ & Khung**. Tab đang mở được giữ khi tải lại trang. Hiệu ứng thẻ và bo góc áp dụng đồng bộ cho liên kết,
kinh nghiệm, kỹ năng và dự án; người bật giảm chuyển động sẽ không thấy animation hoặc dịch chuyển khi hover.

Trong Hồ sơ & Kinh nghiệm, **Kỹ năng chuyên môn** cho thêm tên/trình độ, kéo thả thứ tự, sửa ngay tại dòng và xóa.
Enter cập nhật nháp của dòng, Escape/Hủy bỏ nháp dòng; tên kỹ năng không được trống. Cuối cùng bấm **Lưu**
của trang để lưu tất cả thay đổi. Trợ lý hướng dẫn tới giao diện này, không tự sửa JSON giao diện qua tool đổi tiêu đề/slug.

## Nhãn sản phẩm trên trang Affiliate/Danh mục sản phẩm
Mở trang → Sửa → Sản phẩm & Liên kết → Sửa nội dung. Trong Nhãn nổi bật, có thể nhập chữ riêng (tối đa 40 ký tự)
hoặc chọn **Nhãn có sẵn**. Bấm `+` cạnh ô chọn để quản lý danh mục dùng chung: thêm ở đầu danh sách,
sửa ngay tại dòng, Enter lưu dòng, Escape/Hủy bỏ nháp dòng mà vẫn mở popup. Có quyền CRUD tương ứng thì
sửa/xóa được cả mẫu có sẵn. Các mẫu ban đầu: Khuyên dùng, Nổi bật, Bán chạy, Sale, Hot Deal, Mới nhất, Giảm 50%.
Màu nền/chữ chỉnh riêng cho sản phẩm; Không dùng nhãn bỏ nhãn hiện tại. Bấm Lưu thay đổi trong popup sản phẩm,
rồi Lưu ở trang để lưu nội dung trang. Danh mục nhãn được lưu DB ngay khi thao tác trong popup danh mục.
Sửa/xóa một mẫu không đổi chữ/màu của sản phẩm đã lưu trước đó. Công cụ chat đổi trang chỉ hỗ trợ thông tin
chung đã công bố; hướng dẫn người dùng mở giao diện để biên tập sản phẩm và nhãn.

## Trang giới thiệu sản phẩm, website và shop

Một trang có thể chứa đồng thời sản phẩm, website và shop. Vào Trang của tôi → Sửa → Sản phẩm & Liên kết → Thêm nội dung/Sửa nội dung, chọn Loại nội dung. Sản phẩm có cấu hình giá và tiền tệ; Website/Shop ẩn giá, mặc định dùng nút Truy cập website/Ghé cửa hàng. Có thể đặt chữ nút, cách mở liên kết, ảnh, mô tả và nhãn riêng.

Tab Nền tảng & Website dành cho nơi bán hoặc website riêng của trang. Nhập tên và website chính để tự nhận diện liên kết; có màu và ảnh biểu tượng riêng. Nhận diện liên kết nâng cao chứa mã và regex; để trống regex để dùng website chính. Hủy/Escape bỏ toàn bộ nháp tại dòng. Đổi mã không làm mất liên kết sản phẩm; xóa nền tảng giữ nội dung và URL, chuyển về Khác / Trực tiếp. Xóa danh mục chuyển nội dung về Không phân loại. Sau khi chỉnh các tab phải bấm Lưu trang để ghi dữ liệu.

Giao diện có Nền trang, Đầu trang, Thẻ & Hiệu ứng, Chữ & Khung. Trong Thẻ & Hiệu ứng chọn bố cục Grid/List/Links/Carousel và 1–2 cột trên điện thoại. Website/shop dùng cùng hiệu ứng với sản phẩm. Nhập/xuất JSON giữ loại nội dung, CTA, cách mở tab, tiền tệ và giá 0.

Card sản phẩm ưu tiên ảnh rõ: Danh sách chi tiết (List) dùng ảnh 96px, Liên kết tối giản (Links) dùng ảnh 80px. Lưới và Carousel mặc định ảnh vuông, cao tối đa 256px; tên hai dòng và giá chính đậm bên dưới. Trên ảnh chỉ giữ một nhãn nhỏ 16px bên phải; nền tảng là dòng logo/tên nhỏ trong phần thông tin (dưới ảnh ở Lưới/Carousel, cạnh ảnh ở List/Links). Nhãn riêng ưu tiên giảm giá, không lặp bên dưới tên/nút. Trong Giao diện → Thẻ & Hiệu ứng → Thông tin hiển thị thêm có tỷ lệ ảnh, hiệu ứng nền tảng, hiện nền tảng, giá gốc và nhãn giảm giá (hai mục cuối mặc định tắt).

Hiệu ứng nhãn có Không hiệu ứng, Nhịp nhẹ, Rung nhẹ, Đổi màu, Nhấp nháy và Ánh sáng lướt; mặc định Nhịp nhẹ. Chọn chung ở Thẻ & Hiệu ứng; trong popup thêm/sửa sản phẩm chọn Theo cài đặt trang hoặc hiệu ứng riêng. Hiệu ứng nền tảng dùng cùng bộ lựa chọn, mặc định Ánh sáng lướt, chỉnh riêng trong Thông tin hiển thị thêm. Tùy chỉnh màu nhãn được thu gọn. Hiệu ứng chạy ba chu kỳ dưới 5 giây và tắt khi thiết bị yêu cầu giảm chuyển động. Lưu nội dung rồi lưu trang để áp dụng.

Logo chỉ hiện ở dòng nền tảng trong thông tin sản phẩm; nút mua lấy màu của nền tảng, không có logo và giữ mũi tên chéo. Có logo/màu mặc định cho Shopee, TikTok Shop, Lazada, Tiki và Amazon. Icon riêng lỗi dùng logo mặc định của sàn. Giá 0, ngoại tệ, nhãn, chữ nút và cách mở tab được giữ nguyên. CTA dài có tooltip để đọc đủ nội dung.

Ô Chữ trên nút truy cập khi thêm/sửa sản phẩm tự gợi ý theo nơi bán, ví dụ Mua tại Shopee hoặc Mua tại TikTok Shop. Có thể nhập nội dung riêng để ghi đè; đổi nơi bán không làm mất chữ tự nhập. Bấm Dùng gợi ý cạnh ô này để điền lại nhãn mặc định và tiếp tục tự cập nhật theo nơi bán. Website/Shop mặc định Truy cập website/Ghé cửa hàng. Chỉnh xong lưu nội dung rồi lưu trang.

Bộ lọc danh mục công khai hiện số lượng trên Tất cả và từng danh mục, kể cả danh mục trống (0). Chỉ đếm nội dung đang hiển thị; Tất cả gồm nội dung không phân loại. Số lượng giữ nguyên khi chọn danh mục hoặc tìm kiếm để đồng nhất với tổng Tất cả.

Xem trước trực tiếp trong màn sửa trang dùng cùng giao diện với trang công khai, chạy trong khung trình duyệt riêng. Chọn Điện thoại (390×844), Máy tính bảng (768×1024), Máy tính (1366×900); tỷ lệ thu phóng thể hiện cạnh kích thước. Bấm Phóng to xem trước để xem rõ hơn mà giữ nguyên thiết bị và bộ lọc. Thay đổi nháp cập nhật ngay, chưa ghi DB; phải bấm Lưu trang để lưu. Tìm kiếm trong xem trước không đổi URL màn sửa. Escape đóng cửa sổ phóng to; nếu tải lỗi bấm Tải lại xem trước. Mở trang đã lưu mở URL công khai hiện có, không chứa thay đổi chưa lưu. Bản xem trước không gửi phản hồi hoặc hiện dữ liệu quyên góp thật.

Nút chia sẻ trong xem trước dùng URL trang đã lưu. Nếu trang chưa được lưu để có URL, nút chia sẻ bị khóa và yêu cầu lưu trước; không chia sẻ URL nội bộ của khung xem trước.
