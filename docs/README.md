# Tài liệu toannx.com

Review mặc định dùng tên gốc (theo Git diff), toàn hệ thống thêm `-global`; review plan chỉ có `tnx-review-plan` kiểm đủ case của plan được giao; bảng lệnh, chuẩn báo cáo và lịch sử tại [docs/audit](audit/README.md).

Mục lục mọi tài liệu của dự án. Rule (`rules/`) là chuẩn bắt buộc; các thư mục còn lại mô tả hệ thống đang chạy
ra sao và cách vận hành nó.

Kiểm tài liệu trong code: [chuẩn docstring/comment/DRY](rules/common.md#4-tài-liệu-trong-code), [checklist review](../.agents/skills/tnx-review-code-global/references/documentation-dry-checklist.md). Chạy `python scripts/check-code-docs.py --files <source...>` theo phạm vi; chỉ dùng `--all --report <file.json>` khi được yêu cầu rà toàn hệ thống. Công cụ kiểm cấu trúc, phần ý nghĩa/comment vẫn phải đọc source.

| Thư mục                                | Chứa gì                                                                                                                                                    | Đọc khi                                                                 |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| [rules/](rules/)                       | Rule bắt buộc: `common`, `backend`, `frontend`, `git`                                                                                                      | Trước khi viết bất kỳ dòng code nào                                     |
| [../.agents/rules/](../.agents/rules/) | Rule cho AI: bản tóm tắt của `rules/` có `trigger` (`always_on`/`model_decision`/`glob`/`manual`); `.claude/` sinh tự động bằng `scripts/sync-ai-rules.py` | Sửa rule trong `rules/` (sửa luôn bản AI)                               |
| [common-catalog.md](common-catalog.md) | Danh mục common BE + FE đang có                                                                                                                            | Trước khi viết code (tránh viết lại thứ đã có)                          |
| [architecture/](architecture/)         | Kiến trúc tổng, xác thực, phân quyền, i18n, kiểm thử, đối chiếu tham chiếu, [hạ tầng và hạn mức gói free](architecture/infrastructure.md)                  | Sửa phần nền, cần hiểu luồng chung; thêm việc tốn DB/Redis/R2/function  |
| [guides/](guides/)                     | Hướng dẫn cài đặt, vận hành: triển khai, Cloudflare R2, OAuth, thông báo, [Telegram Webhook](guides/telegram-webhook.md), tài chính                        | Cài môi trường, cấu hình dịch vụ ngoài                                  |
| [modules/](modules/)                   | Mỗi module một thư mục: mục đích, model, quyền, route, sự kiện, webhook                                                                                    | Làm việc trong một module                                               |
| [features/](features/)                 | **Mô tả chức năng**: mỗi file một chức năng, đọc là hiểu luồng xử lý                                                                                       | Sửa hoặc dùng lại một chức năng                                         |
| [plans/](plans/)                       | Kế hoạch đã/đang làm (chia thư mục `YYYY/MM/DD/` theo ngày lập)                                                                                            | Tiếp tục một việc dở dang                                               |
| [audit/](audit/)                       | Báo cáo (`security-verification.md` tái xác nhận bảo mật và `code-audit-tracker.md` theo dõi kiểm toán Code/Security/i18n/Permission từng file)            | Khi cần rà file vừa đổi, tham khảo kết quả cũ hoặc tái xác nhận bảo mật |

- [Kiểm kê API/dịch vụ ngoài](architecture/external-api-inventory.md): các điểm gọi backend, trình duyệt, SDK và tài nguyên remote.

## Module

- [system](modules/system/README.md): tài khoản, vai trò/quyền, phiên, thư viện file, thông báo, tiền tệ, nhật ký.
- [utilities](modules/utilities/README.md): link rút gọn, mã QR, trang tùy chỉnh.
- [novel](modules/novel/README.md): truyện, chương, tác giả, thể loại, tag; trang đọc công khai.
- [finance](modules/finance/README.md): khoản thu, hóa đơn/chứng từ, nền tảng, quy tắc phân loại, SePay.
- [workspace](modules/workspace/README.md): thiết bị & bảo hành, dịch vụ định kỳ, két sắt, nhắc việc, trợ lý AI & lịch.
- [manage-app](modules/manage-app/README.md) (chỉ FE): khung quản trị, màn chọn module, sidebar.
- [home](modules/home/README.md) (chỉ FE): trang công khai, header, trang lỗi.

## Mô tả chức năng

- [Portal, trang công khai và báo cáo](features/portal-public-pages-and-reports.md)
- [Cảnh vườn, thời tiết và âm thanh Home](features/home-scene.md)
- [Ngày và giờ hệ thống](features/system-time.md)

- [Phạm vi quyền: của mình và của mọi người](features/permission-scope.md)
- [Ẩn/khóa giao diện theo quyền](features/permission-ui.md)
- [Cột Thao tác của bảng](features/table-actions.md)
- [Điều hướng quản trị: nhóm, module, cụm, thu gọn](features/admin-navigation.md)
- [File công khai và riêng tư](features/attachment-visibility.md)
- [Thông báo đẩy trên trình duyệt (Web Push)](features/web-push.md)
- [Trợ lý AI & Chatbot đa kênh (Web + Telegram)](features/assistant-ai.md)
- [Bộ tri thức RAG Client Portal: từng nghiệp vụ, nguồn và cách kiểm chứng](features/assistant-knowledge-guide.md)
- [Nút nổi Góp ý / Báo lỗi](features/public-feedback-widget.md)

## Quy định cập nhật

- Đổi hành vi một module (model, quyền, route, sự kiện, webhook/callback) thì sửa `modules/<module>/README.md`
  **trong cùng lần sửa**.
- Đổi cách một chức năng chạy thì sửa file tương ứng trong `features/`; chức năng mới dùng chung nhiều module
  thì thêm file mới (tên kebab-case tiếng Anh, nội dung tiếng Việt) và thêm dòng vào mục lục ở trên.
- Thêm module mới: tạo `modules/<module>/README.md` theo khung của các module có sẵn.
- Một file `features/` trả lời ba câu: chức năng làm gì, chạy thế nào (BE → FE, file chính), quy định khi dùng
  hoặc sửa. Không chép lại rule; dẫn link tới mục rule liên quan.
