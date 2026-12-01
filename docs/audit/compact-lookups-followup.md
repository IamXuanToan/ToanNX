# Tiến độ sửa shortcode gọn

Đã đổi common sang một màn danh sách có editor ở trên, bỏ trường nhóm nghiệp vụ và checkbox cho phép trong editor danh mục đơn giản; tạo mặc định isActive=true. Thêm/sửa không đóng popup. Footer đã giảm khoảng đệm và bỏ nền pill; metadata locale/public thêm hậu tố - ToanNX.

Đã kiểm: 6 unit test common, typecheck và ESLint common đạt. UI localhost xác nhận không còn tab/trường semantic/checkbox; request auth/me có 401 nên cần đăng nhập lại để kiểm đầy đủ CRUD.

Còn phải hoàn tất: scope SYSTEM/PERSONAL với migration, seed, owner isolation và rà Portal; rút gọn các form phức tạp Platform/PagePath/Rule trong shortcut; bố trí field lịch theo recurrence và tự xác định lần đầu khi ẩn năm; widget góp ý mượt và màn Admin avatar riêng; rà toàn bộ absolute title; cập nhật test/RAG/module docs tương ứng. Không coi lượt này là hoàn tất yêu cầu.

## Quyết định thay thế

Yêu cầu mới nhất bỏ hoàn toàn scope SYSTEM/PERSONAL của shortcode: danh mục dùng chung theo quyền CRUD, kể cả mục mặc định (người dùng đã xác nhận). Không triển khai migration scope hay cơ chế Portal actor cho việc này. Xem báo cáo `shared-lookups-permissions-and-focus.md` cho lần sửa hoàn tất. Các hạng mục lịch/widget/title trước đây không thuộc lượt thu gọn quyền và focus này.
