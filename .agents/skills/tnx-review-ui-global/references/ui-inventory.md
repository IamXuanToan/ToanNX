# Mẫu báo cáo kiểm UI

Lưu tại `docs/audit/ui/<global|git-diff>/YYYY-MM-DD-HH-mm-ss.md`; ghi tiến độ sau mỗi nhóm màn. Hàng có nhiều biến thể chưa kiểm phải tách ra hoặc ghi rõ phần thiếu, không gộp thành Đạt.

## Phạm vi và môi trường

- Chế độ: theo Git diff / toàn hệ thống / phạm vi người dùng chỉ định.
- Nguồn phạm vi: staged + unstaged + untracked code; liệt kê các file và caller/common dẫn đến màn liên quan, hoặc inventory routes/navigation/template toàn hệ thống.
- Môi trường, URL frontend/backend, phiên bản code, tài khoản/vai trò mẫu (không ghi mật khẩu/token), dữ liệu mẫu và giới hạn.

## Inventory màn hình và tab

| Module/khu vực | Màn/URL mẫu | Tab/tab lồng | Vai trò | Locale | Viewport/theme | Trạng thái | Bằng chứng hoặc lý do chưa kiểm |
| --- | --- | --- | --- | --- | --- | --- | --- |

Trạng thái: **Chưa kiểm / Đạt / Có lỗi / Đã sửa và kiểm lại / Không áp dụng**. Mỗi tab có hàng riêng; màn không có tab cũng có hàng. Tab có điều kiện cần nêu dữ liệu/quyền làm xuất hiện; variant template công khai có hàng riêng.

## Kết quả tương tác

| Màn/tab | Thao tác và dữ liệu mẫu | Kỳ vọng | Kết quả thực tế | Ảnh/console/network/test | Trạng thái |
| --- | --- | --- | --- | --- | --- |

Ghi các tương tác có trên màn: truy cập trực tiếp, F5/query, lọc/sort/page, form/lưu/reload, dialog/shortcut, focus/bàn phím, lỗi/quyền, responsive/theme/i18n. Phân biệt API thật và mock ở cột bằng chứng.

## Lỗi và tái xác nhận

| Mã lỗi | Màn/tab/biến thể | Bước tái hiện | File:dòng/nguyên nhân | Cách sửa | Bằng chứng kiểm lại |
| --- | --- | --- | --- | --- | --- |

## Bao phủ và việc còn lại

- Tổng màn/tab/biến thể, đã kiểm, đạt, có lỗi, đã sửa và kiểm lại, chưa kiểm, không áp dụng.
- Danh sách chưa kiểm kèm lý do cụ thể; phân biệt phần đã đọc code với UI đã thao tác.
- Lệnh kiểm tra và kết quả; bản ghi kiểm thử đã dọn hoặc còn lại cần xử lý.
