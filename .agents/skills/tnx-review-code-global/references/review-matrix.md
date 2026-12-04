# Câu hỏi rà tĩnh

Chọn các hàng liên quan, đọc source và rule tương ứng. Đây là câu hỏi phân tích code, không phải ma trận bắt buộc chạy ứng dụng.

| Vùng | Kiểm trong source |
| --- | --- |
| Correctness | Nhánh rỗng/sai, biên dữ liệu, exception, async/race, transaction, rollback, double-submit, cache stale và lỗi bị nuốt. |
| Lỗ hổng | Xác thực, quyền/owner, manage_all/read_private, validate đầu vào, CSRF/XSS/SSRF/path traversal, webhook signature và rò rỉ secret/file riêng tư. Chỉ báo có căn cứ. |
| Contract | Route, serializer, status/envelope, mã lỗi, filter/pagination, OpenAPI và service/type FE có khớp nhau. |
| Kiến trúc | BE entrypoint → service → repository → ORM; FE page → view → component/hook → service. Một đơn vị/file, dùng common đúng chỗ. |
| Quy ước | Docstring/comment/DRY, constants/route/key, i18n, Image/Link/primitive, signal và token màu đối chiếu rule. |
| Hiệu năng rõ từ code | N+1 trong vòng lặp, query/request thừa, dữ liệu không giới hạn, cache sai phạm vi, lời gọi ngoài thiếu timeout. Không tuyên bố số đo khi chưa đo. |
| Tài liệu/test có sẵn | Đọc test/docs liên quan để đối chiếu hành vi; sửa lỗi đơn giản thì chỉ kiểm tra tối thiểu/test liên quan khi cần, không dựng chiến dịch kiểm thử. |

## Shortcode — rà tĩnh theo phạm vi

Đối chiếu nguồn DB/seed/FK, shared/owner, validation, giữ nháp và callback/cache từ source common/caller/API. Global quét inventory toàn phạm vi; git-diff chỉ xét mục thay đổi và caller bị ảnh hưởng. Không bắt buộc CRUD/reload, focus, locale/theme hoặc quyền trên trình duyệt. Các bước đó thuộc `tnx-review-ui`, `tnx-test` hoặc audit chuyên trách khi được yêu cầu.
