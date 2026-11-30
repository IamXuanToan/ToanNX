# Kiểm chứng CI trước commit/push — 30/11/2026

## Phạm vi cuối

- Tổng hợp các thay đổi form Nhắc việc, Dịch vụ, Thiết bị, Két sắt, Thu nhập, common control/inline CRUD/Sonner và các phần Cài đặt, Hồ sơ, Telegram trong phiên làm việc.
- Theo yêu cầu cuối, Nền tảng không có shortcut CRUD trong Thu nhập: chỉ search select lấy danh mục DB; quản lý tại trang Nền tảng. Xóa component/hook/type và mode form riêng cho popup. Rule/skill quy định shortcut chỉ cho danh mục đơn giản khoảng 2–3 trường, không ẩn cấu hình để ép vào popup.
- Kiểm trình duyệt mobile: không còn nút quản lý Nền tảng, dropdown tìm YouTube hoạt động, không tràn ngang. Các lượt kiểm trước của form/danh mục được ghi riêng trong báo cáo từng màn.

## Kết quả các cổng

| Cổng | Kết quả |
| --- | --- |
| Rule AI / skill | 16 rule khớp; 13 skill project Codex/Claude khớp; script kiểm workflow có cổng shortcode và giới hạn 2–3 trường. |
| Backend format / lint | Ruff format check 1496 file đạt; ruff check đạt. |
| Backend type | Mypy 1090 source file đạt. Lỗi tham chiếu workspace_setting ở lượt đầu là cache cũ; chạy --no-incremental đạt, sau đó chạy lại lệnh mypy tiêu chuẩn cũng đạt. |
| OpenAPI | spectacular --validate --fail-on-warn với DJANGO_DEBUG=False đạt. |
| Migration parity | makemigrations --check --dry-run không có thay đổi. |
| Backend tests | 1647 passed; PostgreSQL local bằng postgres, --reuse-db, không dùng cloud. |
| API types | Sinh lại bằng pnpm api:types đạt, khớp schema hiện tại. |
| Frontend lint / format | Toàn bộ lint không warning và format:check đạt. |
| Frontend type | next typegen + tsc --noEmit đạt. |
| Frontend unit | 1024 passed, không skip hoặc nới assertion để vượt lỗi. |
| Frontend build | Production build đạt với NEXT_DIST_DIR=.next/ci để không ghi đè dev server; tsconfig trả đúng nội dung ban đầu. |

Không đổi dependency nên không cần cập nhật lockfile. Không chạy full E2E vì không thuộc pipeline CI; các kiểm tra UI đích đã thực hiện trên localhost:3001.

## Lỗi CI đã sửa

- Test fallback AI cấu hình rõ timeout nội bộ 5 giây cho tình huống test, thay vì dựa ENV khi Setting có giá trị khác. Vẫn kiểm giới hạn timeout, fallback/cooldown và dừng khi 401.
- Test câu hỏi gia hạn và lịch âm đồng bộ contract đã chốt: diễn đạt nhà cung cấp tự gia hạn và không hỏi/chèn lựa chọn tháng nhuận.
- Fixture Telegram mô phỏng gửi/sửa tin, dùng callback_data thật có ràng buộc người gửi trong nhóm; test âm vẫn từ chối tài khoản khác trước khi chạy tool.
- Sửa lỗi ForceReply thực tế: câu hỏi nhập tự do gửi tin mới, chỉ xóa trạng thái cũ sau khi gửi thành công. Trả lời thông thường vẫn edit tin trạng thái. Có regression test kiểm không gọi edit, có ForceReply và dọn đúng tin cũ; không gọi Telegram thật trong test.
- Selector test Dialog phân biệt đúng nút Đóng header/footer sau khi i18n, giữ kiểm tra footer đầy đủ.

## Git và giới hạn

- Nhánh develop; hook .githooks đã bật, không bypass, không force push. Stage theo manifest path tường minh, loại env thật/build/cache/phiên test; rà mẫu private key/token và diff-check trước commit.
- Tracker đã đồng bộ. Các file NEEDS_CHECK từ trước vẫn giữ trạng thái; cổng CI xanh không thay cho một lượt audit code/security/i18n/permission toàn hệ thống, không đóng dấu PASS cho phần chưa rà.
- Dự kiến chia ba nhóm commit: form/danh mục; Cài đặt–Hồ sơ–Telegram; rule/skill/tài liệu. Kết quả hash/push được báo trực tiếp sau khi Git thực hiện thành công.
