# Kiểm tra trước commit và push ngày 29/11/2026

Phạm vi là toàn bộ thay đổi Portal, trang công khai, lịch âm/dương, danh mục shortcode và tài liệu của đợt triển khai này. Nhánh `develop`, hooks `.githooks` được giữ nguyên. Không thêm dependency ngoài các gói đã được duyệt trong phiên làm việc.

## Kết quả

- Rule AI: 16 rule đồng bộ; 13 skill project khớp giữa Codex và Claude. Sổ audit đã được đồng bộ; trạng thái `NEEDS_CHECK` được giữ cho các trục chưa audit chuyên biệt, không dùng kết quả CI để đóng dấu audit.
- Dependency: `uv sync --frozen` và `pnpm install --frozen-lockfile` đạt.
- Backend: `ruff format --check .`, `ruff check .`, `mypy .` đạt; mypy kiểm 1.090 file nguồn. OpenAPI chạy với `DJANGO_DEBUG=False`, `spectacular --validate --fail-on-warn` đạt. `makemigrations --check --dry-run` không phát sinh migration.
- PostgreSQL local: `uv run pytest --reuse-db -q` đạt **1.602 test**. Không chạy test trên DB cloud.
- API types: `pnpm api:types` đạt; sinh lại lần nữa cho cùng hash nội dung `api-schema.gen.ts`.
- Frontend: lint không warning, Prettier, typecheck đạt; **945 test trong 84 file** đạt. Build production đạt với `NEXT_DIST_DIR=.next-e2e` để tránh ghi đè server dev; `tsconfig.json` không bị đổi.
- Kiểm đường dẫn nhạy cảm, mẫu private key/token và credential trong diff không phát hiện file cần loại. `git diff --check` đạt. Không đưa log, ảnh QA, env, dependency cài đặt hoặc output build vào commit.

## Sửa lỗi phát hiện khi chạy CI

- Bộ nhận lựa chọn của nháp Trợ lý AI kiểm điều kiện `only_if` trước khi nhận các lựa chọn số/enum. Câu “không lặp” không còn bị nhận thành lựa chọn tháng nhuận khi chưa chọn lịch âm. Bổ sung test cho lịch chưa chọn, dương lịch và âm lịch.
- Test hội thoại nhắc việc chọn rõ lịch âm/dương theo contract mới; vẫn kiểm các lựa chọn còn thiếu, dữ liệu được tạo, liên kết xem lại và phạm vi owner.
- Test gửi Telegram lấy delivery theo thông báo có `dedup_key` tương ứng vì luồng xác minh liên kết nay tạo thêm thông báo riêng; giữ kiểm tra bot ENV và trạng thái gửi.
- Test renderer Tiptap dùng ngữ cảnh dịch thật khi footer cần `useTranslations`; giữ các assertion về token màu và theme. Chuẩn hóa định dạng bốn file frontend.

## Giới hạn

Không chạy toàn bộ E2E vì không thuộc pipeline CI được yêu cầu. Kiểm tra giao diện thật của đợt sửa trước được ghi trong các báo cáo liên quan. Chưa xác minh kết quả GitHub Actions sau push, chưa kiểm Word/Excel bằng ứng dụng desktop và chưa gửi Telegram thật trong lượt này. Không có audit bảo mật/phân quyền chuyên biệt toàn repo trong lượt commit-push.
