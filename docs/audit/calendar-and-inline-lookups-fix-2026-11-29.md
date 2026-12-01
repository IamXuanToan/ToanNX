# Sửa lịch âm/dương và chuẩn hóa shortcut danh mục — 29/11/2026

## Nguyên nhân và thay đổi

- Lịch trước đó tự triển khai công thức thiên văn và có chính sách nhuận hạn chế kỳ lặp. Nay `LunarCalendarService` chỉ bọc `lunar-vn` 1.4.0, UTC+7, không HTTP/DNS hoặc API lịch ngoài. Dependency và uv.lock đã cập nhật. Phạm vi ngày dương hỗ trợ 1900–2100; validators, form, API và metadata model cho AI cùng giới hạn. Migration `workspace.0016` chỉ đổi validator/help_text, SQL no-op, đã áp dụng PostgreSQL local.
- Lặp theo tháng/năm đi qua cả tháng thường và tháng nhuận cùng số theo thứ tự ngày dương. Ví dụ 01/02/2023 âm thường → 20/02/2023 dương; kỳ tiếp theo 01/02 nhuận → 22/03/2023. Không yêu cầu chọn chính sách chỉ tháng nhuận nữa. Ngày 30 thiếu mặc định nhắc ngày cuối tháng và giữ ngày 30 gốc. Field legacy còn lưu để tương thích, `SKIP` của dữ liệu cũ vẫn được giữ; `lunar_leap_policy` không còn hạn chế kỳ lặp. Cơ chế sinh kỳ kế tiếp khi hoàn thành việc hiện tại được giữ theo nghiệp vụ Nhắc việc đang có.
- Common cũ hiện bốn icon và thao tác theo mục đang chọn, không quản lý được từng dòng khác trong danh sách. Nay `InlineLookupManager` dùng một icon `+`, popup cao cố định với tab Thêm/Danh sách; mỗi dòng có Sửa/Xóa theo quyền. `InlineLookupSelect` cung cấp editor cho danh mục đơn giản; form phức tạp tái sử dụng form đầy đủ. Tạo chọn mục mới; sửa/xóa dòng khác giữ lựa chọn form cha; đóng trả focus về nút cộng. API lỗi giữ editor/confirm, chỉ gợi ý thay thế khi xóa trả 409.
- Đã chuyển WorkspaceOption (7 nhóm), SubscriptionProvider, InvoiceType, ReminderTopic, Platform, PagePath và shortcut Quy tắc phân loại sang common. Giữ màu chủ đề, khóa chủ đề hệ thống, URL nhà cung cấp, đầy đủ field nền tảng/đường dẫn, regex tester và quy tắc nháp. Danh sách chủ đề/quy tắc dùng listAll với signal, không cắt sau 100 dòng. Hook component quy tắc đã chuyển từ gọi service trực tiếp sang hook mutation module. Nút submit ở footer portal dùng FormSubmitButton; form con chặn submit lan lên form cha, popup form đầy đủ khóa chuyển tab/đóng khi đang lưu.

## Tài liệu và rule

- Kiểm kê API, SDK, ảnh/script/iframe ngoài tại [external-api-inventory](../architecture/external-api-inventory.md), phân biệt API nội bộ và dịch vụ DB/Redis/SMTP. Nêu rõ điều kiện bật, dữ liệu gửi, timeout/fallback và điểm chưa có timeout riêng; không ghi bí mật.
- Đồng bộ docs/rules, .agents/rules, AGENTS.md/CLAUDE.md/prompt.md, common catalog, README module, feature, plan và RAG. Rule mới yêu cầu lịch dùng thư viện offline, shortcut dùng common một nút cộng và cập nhật kiểm kê API ngoài cùng lần thay đổi.

## Bằng chứng kiểm tra local

- Backend: 60 test trong 6 file liên quan đạt: lịch, API chuyển đổi, tạo/cập nhật nhắc việc, tool specs AI và scope guard. Có test chặn socket, mốc Tết Việt Nam 1985/2024/2025/2026, tháng nhuận 2004/2023, round-trip 1901–2100, ngoài phạm vi thư viện, monthly/yearly đi qua hai lần tháng 2 năm 2023, giữ ngày 30 và completion idempotent.
- Ruff check/format phần Python sửa đạt; mypy 8 file nguồn đạt. `makemigrations --check --dry-run`: không còn lệch model. Đã sinh lại API types.
- Frontend: 15 test trong 6 file đúng các luồng common lookup, draft rule, retry tạo nền tảng, footer form; kiểm thêm code conventions, một đơn vị/file, cấu trúc module, messages và theme token (541 test quy ước đạt). Typecheck và ESLint/Prettier phần sửa đạt. Không chạy toàn bộ test/E2E.
- Playwright headless với backend thật tại localhost: tạo/sửa/xóa nhà cung cấp và gợi ý URL, giữ form dịch vụ và trả focus; tạo/sửa/xóa chủ đề cá nhân, khóa Sửa/Xóa của chủ đề hệ thống; tạo nền tảng kèm quy tắc nháp, đọc lại quy tắc đã lưu rồi xóa quy tắc/nền tảng; tạo/sửa/xóa đường dẫn trong popup tạo trang. Dữ liệu QA vừa tạo đã được xóa. Đã xem ảnh mobile 375px và desktop 1366px, không cuộn ngang; lịch 01/01/2026 âm hiển thị 17/02/2026 dương. Không có lỗi console ứng dụng trong các lượt kiểm; còn cảnh báo preload CSS của Next dev.
- RAG đã sync lại; rule/skill parity đạt. Graph được cập nhật theo common mới, không gọi LLM để gắn nhãn.

## Giới hạn xác minh

Chưa deploy production, chưa gửi Telegram/email thật và chưa kiểm lưu lượng hay container GTM production. Danh sách API ngoài dựa vào source, không khẳng định mọi tích hợp đều đang bật. Spec E2E tài chính đã cập nhật theo UI mới; luồng được thao tác headless tương ứng, chưa chạy toàn bộ spec tài chính có các bước nghiệp vụ khác.
