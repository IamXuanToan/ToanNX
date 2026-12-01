# Kiểm tra Cài đặt, Telegram và Hồ sơ — 30/11/2026

## Thay đổi

- Cài đặt dùng một màn, bỏ ba tab Tham số/Đăng nhập/Telegram và phần chỉnh cờ đăng nhập trùng với bảng. Link tab cũ giữ nguyên query Hồ sơ/bộ lọc khi chuẩn hóa. Mô tả dễ đọc trước khóa kỹ thuật; không Xóa/chọn xóa lô, API từ chối DELETE/bulk-delete kể cả Admin.
- Giữ cơ chế xác minh Telegram qua mã Start riêng; bổ sung ràng buộc một-một giữa private Telegram ID và tài khoản. Migration `system.0019` thêm trạng thái quyền bot và yêu cầu xác minh lại các liên kết cũ mơ hồ.
- Nhóm lấy danh tính từ private link của người gửi, kiểm `AssistantPermission.CHAT`; các tool tiếp tục kiểm quyền riêng. Không lấy quyền/dữ liệu chủ phòng làm dự phòng. Callback nhóm gắn ID người hỏi, người khác không chọn thay.
- Gửi tin reply đang xử lý trước AI/QStash, chuyển message_id qua hàng đợi và sửa chính tin đó thành kết quả/lỗi. Kiểm lại liên kết/quyền khi worker chạy; webhook ngoài không được truyền ID tin cần sửa. Edit thất bại mới gửi tin dự phòng, kết quả dài có thể chia đoạn. Telegram trả “message is not modified” được coi là thành công.
- Kiểm quyền bot bằng getMe/getChatMember/getChat. Nhận mọi tin cần bot có quyền gửi và nhận mọi tin; không yêu cầu admin chỉ để sửa tin của chính bot.
- Timeout AI nội bộ mặc định 60 giây/model, giới hạn 1–60; tổng ngân sách 180 giây, client 185 giây. Không thay bí mật ENV.
- Hồ sơ tách Telegram cá nhân ở Tài khoản liên kết, nhóm ở Thông báo. Danh sách Hồ sơ dùng `mine=true`, kể cả Admin; API vận hành vẫn giữ `manage_all` khi không lọc.
- Thông báo mặc định 10 sự kiện nghiệp vụ/trang, tìm kiếm/lọc chức năng/loại sự kiện. Giữ nháp trên toàn danh sách khi đổi trang. URL có tiền tố `notification_` để không ghi đè bảng nền.

## Bằng chứng

- 664 test frontend liên quan đạt: hồ sơ, Telegram bot, i18n, cấu trúc, quy ước bảng/code, URL state và tiền tố, nháp tùy chọn thông báo.
- 24 test backend giả lập đạt: danh tính người gửi, từ chối người chưa liên kết/thiếu quyền, trạng thái trước AI, QStash giữ message_id, lỗi thay tin chờ, thu hồi quyền/đổi chế độ nhóm trong hàng đợi, callback khác người, quyền bot thực tế và timeout/validation. Không gọi Telegram/LLM thật.
- ESLint và TypeScript đạt trong phạm vi kiểm tra. Ruff đạt; OpenAPI `--validate --fail-on-warn` đạt và đã sinh lại API types. `makemigrations --check --dry-run` không phát hiện lệch; migration đã áp dụng PostgreSQL local.
- API local: DELETE cài đặt trả 403; POST bulk-delete trả 404. Timeout hiện là 60; bốn đầu vào 0, 61, true và chuỗi "60" đều trả 400, giá trị cũ giữ nguyên. GET Telegram `mine=true` trả 200.
- Playwright mở trang Cài đặt và Hồ sơ thực tế, chuyển tab, chụp/xem ảnh desktop và 375px. Ma trận có 10 dòng + header, không tràn ngang toàn trang; bảng kênh có cuộn ngang bên trong và hướng dẫn trên mobile. Không ghi nhận pageerror hoặc API lỗi trong lượt kiểm tra thành công.
- Kiểm tra thêm Settings tiếng Anh và Hồ sơ tablet 768px: không có console error/pageerror, không tràn ngang, font/CSS hệ thống được áp dụng đúng. Chạy lại 12 test hồ sơ/i18n/lọc thông báo sau sửa responsive đều đạt.
- Khi chụp ảnh phát hiện thẻ bật Push bị bóp tiêu đề ở mobile: đã sửa header tự xuống hàng, giữ icon không co. Loading Telegram không còn đồng thời hiện trạng thái rỗng/nút tạo khả dụng.
- Playwright với API giả lập: thiếu quyền đọc nhóm thì tùy chọn mọi tin bị khóa; Kiểm tra quyền bot cập nhật trạng thái rồi cho đổi chế độ (1 verify, 1 PATCH). Enter tìm kiếm không tự lưu form; lưu sau đổi trang gửi đủ 17 nháp sự kiện. Không sửa dữ liệu Telegram/tùy chọn thật trong bài kiểm tra này.
- Server thử webpack thiếu xử lý Tailwind của dự án; đã khôi phục Turbopack, đổi tên cache dev cũ trong workspace và chụp lại với CSS đầy đủ. Không đổi cấu hình dự án hay cài dependency.
- Đã cập nhật quy chuẩn, tài liệu module/common, danh mục API ngoài, hướng dẫn triển khai và tri thức Portal; đồng bộ rule AI và tri thức local không gọi embedding ngoài.

## Giới hạn

- Test API/constraint cần DB chưa chạy được: PostgreSQL local từ chối mật khẩu tài khoản `postgress` theo DATABASE_URL bắt buộc của repo. Đã bổ sung test hồi quy cho cấm xóa, liên kết duy nhất, lọc Hồ sơ và chế độ nhóm; chưa tuyên bố các test DB này đạt.
- Mypy còn lỗi có sẵn tại `app/system/models/user.py`: import thiếu `app.workspace.models.workspace_setting`. Lỗi kiểu phát hiện ở phần sửa đã xử lý; lần chạy lại chỉ còn import trên.
- Chưa gửi tin vào Telegram thật hoặc gọi model thật. Luồng Bot API/AI/QStash được kiểm bằng mock; giới hạn runtime hosting vẫn áp dụng cho timeout dài.

Ảnh và log kiểm tra nằm trong `.playwright-cli/` (không đưa phiên đăng nhập vào Git).

## Điều chỉnh bố cục theo phản hồi

- Bỏ ba tab Cài đặt và khối chỉnh đăng nhập trùng với bảng; chỉ một màn bot vận hành + bảng tham số.
- Link tab cũ được chuẩn hóa nhưng vẫn giữ `profile=open`, `profileTab=social`, tìm kiếm và bộ lọc.
- Telegram trở thành card thứ ba ngay trong danh sách Google/GitHub của popup và trang Hồ sơ. Cùng bố cục icon/tên/trạng thái/nút, không còn khối danh sách Telegram riêng.
- Giữ xác minh Start trong card, bot chưa cấu hình thì khóa liên kết; hủy liên kết có xác nhận và chỉ đóng khi mutation thành công. Tách state/handler vào hook, dùng lại luồng đăng ký/xác minh và mutation chung.
- 546 test frontend liên quan đạt (card, URL cũ, popup/trang Hồ sơ, i18n, cấu trúc file/component). ESLint và TypeScript đạt.
- Playwright xác minh cả ba link cũ về cùng màn; popup vẫn mở đúng tab tài khoản, danh sách có ba card ngang hàng. Luồng API giả lập: 1 đăng ký private, xác minh lỗi giữ card chờ, lần hai thành công, hủy hộp xác nhận không xóa, xác nhận mới xóa (1 DELETE). Không gửi Telegram thật.
- Đã xem ảnh popup desktop/mobile và trang Hồ sơ mobile; lượt kiểm tra cuối không có pageerror/console error và không tràn ngang. Cache `.next` phát sinh stale task/JSON nội bộ của Turbopack; đã phục hồi server local bằng `NEXT_DIST_DIR=.next-e2e` được hỗ trợ sẵn, không đổi dependency hay cấu hình source. Windows từ chối đổi tên cache gốc; cache gốc chưa được xóa.
