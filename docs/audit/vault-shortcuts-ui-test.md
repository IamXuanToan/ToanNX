# Két sắt — danh mục DB và giao diện (30/11/2026)

## Nguyên nhân và thay đổi

- Sau khi common ngừng chèn enum thành lựa chọn giả, Két sắt thiếu dữ liệu phân loại mẫu trong DB. Form còn mặc định chuỗi `SERVER` chưa gắn FK và không ánh xạ lỗi API snake_case về ô người dùng thấy.
- Migration `0021_seed_vault_catalog` bổ sung 6 phân loại; không ghi đè tên/trạng thái hoặc khôi phục mục đã xóa. Form tạo chọn `ACCOUNT` khớp model và gắn UUID của mục đang hoạt động; tải lại danh mục giữ nháp, không thay lựa chọn đã sửa hoặc phân loại của bản ghi cũ.
- Lỗi `category_ref_id` hiển thị tại Phân loại. Chọn lại mục sẽ validate và xóa lỗi. Lưu lỗi giữ nguyên nội dung đang nhập.
- Dùng common `FormLayout`, `WorkspaceOptionSelect`, `PasswordInput`, `TagsInput`: Thông tin bí mật ở cột chính, Phân loại & Ghi chú ở cột phụ, mobile xếp dọc. Tiêu đề ngắn vừa header mobile; hướng dẫn mã hóa/quyền giải mã và ghi chú không chứa bí mật. Giới hạn secret 10000 ký tự khớp API; sửa để trống không gửi secret.
- Giữ phong cách Clean, token xanh, font và Light/Dark hiện có; không thêm dependency, đổi API hay quyền. Cập nhật tài liệu module/chức năng và tri thức Portal.

## Kết quả kiểm chứng

- PostgreSQL local dùng tài khoản `postgres` theo yêu cầu và `--reuse-db`: 9 test đạt, gồm seed Thiết bị/Két sắt, tạo/sửa/xem/xóa/giải mã Két sắt, tạo/sửa danh mục. Các test API hiện có bao phủ 401/403, mã hóa DB, không lộ bản rõ trong response/nhật ký và owner isolation khi giải mã.
- Test seed Thiết bị từng bị chặn do tài khoản `postgress` đã được chạy lại riêng: 1 test đạt. Báo cáo Thiết bị đã cập nhật kết quả.
- 574 test frontend liên quan đạt: state/schema Két sắt, snapshot danh mục DB-only, common shortcut/nhãn, i18n và quy ước component/code. ESLint và TypeScript đạt.
- Ruff format/check đạt. `sqlmigrate` kiểm RunPython; migration áp dụng local thành công, `makemigrations --check --dry-run` không phát sinh thay đổi.
- Playwright trên URL thật: lỗi tiêu đề/bí mật bắt buộc và URL sai hiện đúng trường; Enter/dấu phẩy tạo hai nhãn. Thêm phân loại qua shortcut, sửa ngay dòng rồi đóng vẫn giữ tiêu đề và bí mật của form cha.
- Tạo mục thật trả 201, lưu đúng ID phân loại và nhãn; response không có `secret`. Tải lại giữ phân loại, ô bí mật trống. Xóa mục QA và phân loại QA đều trả 204, không thay dữ liệu nghiệp vụ có sẵn.
- Chụp và xem desktop 1440px, mobile 375px, tablet 768px, Light/Dark và bản tiếng Anh. Không tràn ngang; lượt tương tác không có pageerror/API lỗi.
- Đồng bộ tri thức local qua `sync_assistant_knowledge --no-embed`.

## Giới hạn và cảnh báo còn lại

- Mypy trên hai file Python mới còn bị import liên quan ở `backend/app/system/models/user.py` chặn: không tìm thấy `app.workspace.models.workspace_setting`. Không bỏ qua kiểm tra hoặc sửa ngoài phạm vi để che lỗi.
- Probe UI đã chạy. P1 thuộc nhãn Studio ở shell có tương phản 4.20:1 (ngưỡng 4.5:1), nằm ngoài form đang sửa. Chữ nhỏ của điều hướng mobile/nhãn cụm cũng thuộc shell hiện hữu.
- Probe báo vùng nhập bên trong TagsInput cao 28px và nút trợ giúp 24px: đây là common chip input hiện có; khung ngoài vẫn cao tối thiểu 40px. Cảnh báo so mép ô với nút tính cả select và nút `+`; chúng có chủ đích đặt cùng hàng. Viền card dùng token của dự án. Không kết luận toàn bộ probe đạt.

Ảnh/script/log local: `.playwright-cli/vault-*`. Phiên đăng nhập test được dọn sau khi hoàn tất; ảnh không chứa bí mật thật.
