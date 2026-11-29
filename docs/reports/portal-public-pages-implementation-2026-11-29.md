# Kết quả triển khai Portal, trang công khai và báo cáo

Phạm vi: 24 mục người dùng giao, mục 8 bỏ qua; shortcode là nút CRUD cạnh ô chọn. Nhánh hiện tại, không commit/push/deploy.

## Đã triển khai

| Mục | Thay đổi |
| --- | --- |
| 1 | Nhập ngày âm/dương, quy đổi UTC+7, lặp tháng/năm và lựa chọn ngày 30/tháng nhuận |
| 2 | Telegram pending qua F5, deep link, xác nhận/tin thử qua outbox, idempotency và test-status |
| 3 | FAB kéo thả/bấm/gửi lỗi và cấu hình avatar công khai |
| 4, 14 | Hover, entrance, highlight phối hợp, reduced-motion |
| 5, 7 | Huy hiệu trang trí rõ nghĩa, không bị avatar crop; bỏ lời khẳng định shortlink đã kiểm duyệt an toàn |
| 6, 22 | Metadata title/canonical/OG/Twitter trong HTML, sitemap chia phần URL công khai |
| 9, 13, 24 | Nhãn tự nhập, màu/favicon/icon nơi bán, sửa mô tả và dữ liệu sản phẩm lấy từ URL |
| 10, 11 | Trang trống đủ chiều cao màn hình, footer trang/shortlink |
| 12 | Tất cả luôn đếm tổng sản phẩm |
| 15–17, 19–20 | CRUD danh mục, provider URL, platform form tại ô chọn, loại hóa đơn; FK/legacy/backfill/filter/quyền/thay thế |
| 18, 21 | Trang quyên góp và báo cáo responsive, biểu đồ đủ chiều ngang |
| 23 | XLSX/DOCX có preset, cùng filter/scope/snapshot với báo cáo |

## Bằng chứng local

- API test phân quyền/owner/validation, không gửi Telegram trong request, retry chống trùng và trạng thái chat; hồi quy NotificationService.
- Đối chiếu báo cáo tài chính 2026 cũ và xuất cùng bộ lọc; kiểm tệp bằng openpyxl/python-docx: sheet/table, freeze panes, kiểu ngày/số, khổ ngang, đầu bảng lặp, số trang, formula injection, null không thành 0.
- Lịch âm kiểm Tết 1985/2024/2025/2026, tháng nhuận, round-trip 1901–2198, completion monthly idempotent và chuyển về lịch dương.
- Playwright headless: nhập 01/01/2026 âm → 17/02/2026 dương; tạo/xóa provider trong form và URL được suggest; kéo FAB rồi bấm mở popup; tải Excel/Word từ màn báo cáo; title/OG HTML và sitemap case-sensitive.
- Trang AFFILIATE/BIO/DONATION/LEGACY_PAGE kiểm 375/768/1366/1920, chiều cao >= viewport, không tràn ngang; báo cáo và quyên góp có ảnh desktop/mobile đã xem. Dữ liệu thử báo cáo/provider/page/shortlink được dọn sau kiểm tra. Thống kê quà dương tính được mock ở browser, không tạo giao dịch thanh toán.
- Benchmark renderer trên máy local: XLSX 10.000 dòng khoảng 6,95 giây/347 KB; DOCX 1.000 dòng khoảng 1,67 giây/43 KB. Không đại diện thời gian cold start trên Vercel.

## Giới hạn kiểm chứng

Chưa triển khai production, chưa gửi Telegram thật hoặc xác minh webhook thật. Word/Excel đã kiểm cấu trúc tệp và tải từ UI; chưa render bằng Microsoft Word/Excel desktop. Một favicon thử example.com trả 404 và chuyển biểu tượng dự phòng đúng; lỗi kết nối trong lúc server dev khởi động lại được tách khỏi kết quả sau khi server sẵn sàng.

Bộ duyệt tự động đã từ chối đề xuất thêm nhánh xác minh Telegram theo DEBUG; đề xuất bị loại, bước xác minh gốc được giữ nguyên. Không còn hành động đó trong phạm vi chờ duyệt.

## Kiểm tra cuối

- Backend: 267 test liên quan trong 58 file đạt; các lượt bổ sung cache metadata/export/OpenAPI đạt. Ruff format/check và mypy trên 199 file Python đã đổi đạt.
- Frontend: 46 test trong 10 file đạt; lượt quy ước bảng/module/API/theme + inline lookup 116 test đạt. Test thử lại nền tảng sau lỗi quy tắc con đạt, không tạo trùng nền tảng/quy tắc đã lưu.
- Build production (thư mục tạm riêng) đạt; thư mục tạm được dọn và include TypeScript đã trả lại. Typecheck, lint/format phần sửa, kiểm đồng bộ 16 rule và 13 skill đạt. Migrations local không còn lệch model; đã sinh lại API types và cập nhật graph.
- Các giới hạn độ dài form danh mục/dịch vụ/thiết bị đồng bộ backend; trường lịch sử lịch âm và danh mục có bản dịch Việt/Anh.

- Kết thúc: đã ghi 393 file vào audit tracker và cập nhật graph; kiểm rule/skill và migration tiếp tục đạt. Đã mở thật dialog public_feedback_config tại Quản trị → Hệ thống → Cài đặt, thấy nút chọn ảnh từ Thư viện; ảnh chụp `.playwright-cli/avatar-settings.png` đã xem.

Bản sửa tiếp theo theo yêu cầu mới về thư viện lịch và shortcut một icon cộng: [calendar-and-inline-lookups-fix-2026-11-29](calendar-and-inline-lookups-fix-2026-11-29.md). Giới hạn lịch và chính sách nhuận trong báo cáo đó thay thế thiết kế tương ứng ở lần triển khai ban đầu này.
