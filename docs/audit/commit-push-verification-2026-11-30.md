# Xác minh trước commit/push — 30/11/2026

Nhánh `develop`, upstream `origin/develop`; `core.hooksPath=.githooks`. Đã fetch và xác nhận không có commit remote mới cần tích hợp. Phạm vi là các thay đổi form email, trang công khai, hồ sơ năng lực, sản phẩm/website/shop và danh mục nhãn trong phiên làm việc.

| Pha / cổng | Kết quả local |
| --- | --- |
| Rule AI | 16 rule khớp |
| Skill project | 13 skill khớp |
| Audit tracker | Đồng bộ 3750 file; 915 mục NEEDS_CHECK được giữ cho lượt audit theo trục |
| Backend format / lint | 1497 file đã đúng định dạng; ruff không lỗi |
| Backend mypy | 1090 source file không lỗi |
| OpenAPI | `spectacular --validate --fail-on-warn` với `DJANGO_DEBUG=False` đạt |
| Migration parity | `makemigrations --check --dry-run`: không có thay đổi |
| Backend test | 1652 test đạt, PostgreSQL local, `--reuse-db` |
| API types | Sinh lại; thay đổi hợp lệ là enum PAGE_BADGE và được đưa cùng migration/model |
| Frontend lint | Đạt, `--max-warnings 0` |
| Frontend format | Đạt toàn bộ |
| Frontend typecheck | Đạt |
| Frontend unit test | 1052 test / 105 file đạt |
| Frontend production build | Đạt, sinh 213 trang; tsconfig không đổi |
| File nhạy cảm | Các path thay đổi không chứa env/build/dependency/media; không thấy mẫu private key/token phổ biến trong lượt quét chọn lọc |

Đã sửa ba nguyên nhân làm cổng frontend thất bại: truy vấn ByRole truyền `exact` không được hỗ trợ; test tab dùng tên Sản phẩm & Link cũ; nhập nhiều ký tự vào form email khiến test vượt thời gian khi chạy toàn suite. Test email dùng thao tác dán để thiết lập cùng dữ liệu, giữ nguyên assertion submit/nội dung đa ngôn ngữ và biến trộn. Prettier cũng chuẩn hóa file test inline lookup.

Không chạy toàn bộ E2E trong workflow commit-push; CI GitHub không chứa cổng này. Các luồng UI mới đã được kiểm trực tiếp và có 8 Playwright đạt ở lượt sửa trang trước đó. Không có thay đổi dependency nên không cần cập nhật lockfile. Sổ audit giữ trạng thái chờ thay vì tự đóng dấu rà soát chuyên sâu từ kết quả CI.
