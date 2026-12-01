# Kiểm thử CRUD Nhắc việc và thông báo — 30/11/2026

## Phạm vi và môi trường

- Frontend dev `localhost:3001`, API dev `localhost:8001`; tài khoản mẫu `admin_test`, `portal_member`, `fin_viewer`. Chỉ tạo dữ liệu có tiền tố `E2E-reminder-` / `QA-reminder-`; dọn qua API sau kiểm thử.
- Test E2E lưu lâu dài: `frontend/tests/e2e/reminder-crud-notifications.spec.ts`. Cấu hình chính của repo chạy trên `3002/8002` với DB E2E; lần này dùng cấu hình tạm `.playwright-cli/reminder-local.config.ts` để kiểm đúng URL người dùng giao. Bản sao phiên đăng nhập local được xóa sau khi chạy.

## Kết quả đạt

- **3 kịch bản E2E** (chạy đạt cùng nhau): tạo/xem/sửa/hoàn thành/xóa nhắc việc; F5 giữ giá trị; tab lịch sử và nút quay lại; danh sách không có bản trùng khi double-click Lưu; chọn ngày/tháng/năm âm và ẩn trường theo lặp tháng/năm; CRUD Chủ đề ngay tại dòng, hủy nháp giữ form cha; đếm phần tử Sonner xác nhận một toast cho mỗi lần tạo/sửa/xóa. Giới hạn 13 mốc bị chặn tại form, không gửi POST.
- **22 kiểm tra API thật**: dữ liệu đầy đủ, chuẩn hóa mốc `[3,6,3]` thành `[6,3]`; detail/update; tiêu đề trống, phút >10080, mốc 0/366, hơn 12 mốc trả 400; hoàn thành hàng tháng 31/01 → 28/02, lặp PATCH không sinh hai kỳ; âm lịch có cả tháng thường/tháng nhuận; tìm kiếm/lọc; bulk update/delete; 401/403 và owner read/update/delete trả 404. Kết quả ở lượt `reminder-api-check.js`.
- **25 test Python không cần DB**: 20 test lịch âm có sẵn và 5 test mốc thông báo mới. Đúng 08:00 UTC+7 mặc định, nhắc trước phút đúng ranh giới giây, mốc 1/3 ngày theo ngày địa phương, khóa lịch ổn định khi chạy lại và thay đổi khi dời giờ. `NotificationService` được thay bằng dependency giả trong test thời điểm: kiểm payload/recipient/key, không gửi ra ngoài.
- **29 test FE**: schema/form nhắc việc, chip ngày, mutation Sonner, quy ước ownership toast, messages vi/en và common select/focus và gating bộ lọc Chủ đề theo quyền. Lint/format/typecheck phần FE sửa đạt; Ruff test Python mới đạt.
- **Monkey seed `20261130`**: 25 bước với tài khoản Portal mẫu, route vi/en tạo nhắc việc; click, nhập fuzz, reload/back và resize. Lượt đầu không có findings; các vòng tiếp theo bắt được race focus và request Chủ đề 403 ở danh sách thành viên. Đã chuyển thành regression và sửa; lượt cuối 25 bước, 0 findings. Kiểm request thật vi/en của danh sách thành viên không còn 403. Ranh giới đa vai trò được kiểm riêng: `fin_viewer` thấy Forbidden, `portal_member` mở được form.
- Ảnh vi/en ở 375×812, 768×1024, 1440×1024 đã mở xem; không tràn ngang. Screenshot form tại `.playwright-cli/reminder-{vi|en}-{375|768|1440}.png`; ảnh vai trò và report monkey cùng thư mục artifact.

## Lỗi phát hiện và đã sửa

1. FE chưa kiểm giới hạn 12 mốc ngày trong khi BE giới hạn 12: thêm validation từng mốc 1–365 và giới hạn 12, thông báo vi/en, regression unit và E2E chặn request.
2. Tablet 768px với sidebar khiến ô Chủ đề bị cắt chữ: cụm Chủ đề/Ưu tiên chỉ chia hai cột từ `lg`; giữ form đọc được ở tablet.
3. Chuyển nhanh từ select Loại lịch sang Lặp lại có thể bị popup cũ trả focus làm popup mới tự đóng. `SelectField.onCloseAutoFocus` giữ focus nếu người dùng đã mở select khác; đóng bình thường vẫn trả focus. Unit regression và E2E giữ thao tác chuyển nhanh để kiểm lại.

4. Danh sách Nhắc việc tải Chủ đề dù thiếu quyền đọc, gây HTTP 403 cho thành viên. Chuyển sang `useReminderTopicOptions(canReadTopics)`, vừa gate đúng quyền vừa lấy đủ danh mục thay vì chỉ 100 mục; thêm unit regression cho hai nhánh quyền.

## Giới hạn chưa xác nhận

- `pytest --reuse-db` CRUD với DATABASE_URL local đúng rule (`postgres@localhost`) gặp lỗi xác thực PostgreSQL: **12 lỗi setup DB**, không phải assertion thất bại. CRUD vẫn được kiểm qua API/server dev thật như trên; không đổi user/password/role của PostgreSQL để né cấu hình.
- Chưa chạy được integration `test_cron_tick_api.py` / `test_cron_dispatch_due_api.py` trên DB test do cùng lỗi tài khoản local. Chưa xác minh việc ghi outbox/dedup PostgreSQL và giao tin thực tế tới email, Telegram hoặc push. Không gọi cron toàn hệ thống dev để tránh gửi các việc có sẵn ngoài dữ liệu test.
- Mypy của file Python test bị chặn bởi import có sẵn trong `app/system/models/user.py`: thiếu `app.workspace.models.workspace_setting`; không sửa phần ngoài phạm vi này.
- Các lượt E2E đầu có lỗi locator (`Xóa`/`Xoá`, `dialog`/`alertdialog`, nhãn kỳ lặp), bản sao phiên test cũ hết hạn và race focus khi chuyển select. Lỗi locator/phiên được sửa ở harness; race focus được sửa tại common sản phẩm và có regression riêng.

## Lệnh kiểm tra chính

```text
pnpm --dir frontend e2e tests/e2e/reminder-crud-notifications.spec.ts
pnpm --dir frontend exec vitest run tests/unit/messages.test.ts tests/unit/reminder-form.test.tsx tests/unit/tag-input.test.tsx tests/unit/resource-mutation-toast.test.tsx tests/unit/toast-ownership.test.ts --maxWorkers=1
uv run pytest --reuse-db app/workspace/tests/test_reminder_notification_schedule.py app/workspace/tests/test_lunar_calendar.py -q
node .agents/skills/test/scripts/monkey-explore.mjs --base-url http://localhost:3001 --email portal_member --routes /vi/ca-nhan/nhac-viec/tao-moi,/en/portal/reminders/new --steps 25 --seed 20261130
```

Lệnh monkey cần mật khẩu seed local khi chạy lại; không lưu bản sao session vào Git. Không chạy toàn bộ suite, không thay API/schema backend.
