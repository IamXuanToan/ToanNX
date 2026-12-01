# Kiểm chứng sửa danh mục tại dòng — 30/11/2026

- Common `InlineLookupManager` nhận `editingId` từ mọi caller: `InlineLookupSelect` (WorkspaceOption, nhà cung cấp, loại hóa đơn), Chủ đề nhắc việc, Nền tảng, Đường dẫn trang và Quy tắc nền tảng.
- Form đầy đủ hiển thị trong đúng dòng, nền/viền nhận diện; ✓/× thay Sửa/Xóa. `FormActionsHiddenContext` ẩn nút footer trùng lặp, dialog lồng đặt lại context để giữ thao tác riêng.
- Unit test bao phủ đúng ID, không submit form cha, quyền chỉ đọc, hủy/Escape, lỗi giữ nháp, focus trong/sau request, form đầy đủ, dialog lồng và quy tắc nháp.
- Trình duyệt local: Chủ đề ở 1440px/375px không tràn ngang; hủy không đóng popup; tên trống báo lỗi tại dòng; PATCH lưu nguyên tên/màu hiện có trả 200 và trả focus đúng nút Sửa. Nhà cung cấp trên form dịch vụ hiện không có dữ liệu để sửa trực tiếp; nhánh common này được kiểm bằng unit test.
- Probe: `.playwright-cli/inline-row-probe/report.json`, ảnh desktop/mobile đã xem. Các cảnh báo P1–P10 về tương phản thuộc trang nền bị modal phủ lớp mờ, không phải control trong editor; không dùng kết quả đo phần nền này để sửa token. Cảnh báo lệch mép so sánh editor có hai nút bên phải với dòng xem rộng toàn khung, là bố cục chủ ý. Cỡ chữ sidebar và badge Studio là phần shell có sẵn ngoài phạm vi.
- Không đổi API, model hay quyền backend. Không chạy toàn bộ suite backend/frontend.
