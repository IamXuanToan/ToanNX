# Kho audit và tái kiểm ToanNX

**Review code là rà tĩnh và sửa lỗi đơn giản**: `tnx-review-code` và `tnx-review-code-global` đối chiếu rule, tìm bug/lỗ hổng và tự sửa lỗi đơn giản đã rõ từ source: bản sửa cục bộ, ít rủi ro, giữ contract và kiến trúc. Lỗi phức tạp, liên quan quyết định nghiệp vụ, quyền/bảo mật nhạy cảm, migration hoặc phải kiểm chứng rộng thì báo finding/hướng sửa, không tự mở rộng xử lý. Sau sửa chạy kiểm tra tối thiểu đúng phần thay đổi; không mặc định dựng DB/server/tài khoản QA, tạo test hàng loạt, mở browser hay kiểm ma trận UI/quyền/locale/theme. Global quét inventory rồi đọc sâu phần rủi ro; phân biệt đã quét và đã đọc. Hoàn tất sau lượt rà, sửa lỗi đơn giản và báo lỗi phức tạp còn lại; không lặp kiểm–sửa vô hạn. Công việc sửa lớn hoặc kiểm thử chuyên sâu chỉ thực hiện khi được giao rõ.

Mọi review (code, UI, bảo mật, i18n, phân quyền, plan và bộ skill/rule) phải lưu kết quả tại `docs/audit/`, kể cả không có phát hiện, không có diff hoặc môi trường bị chặn. Không chỉ trả kết quả trong chat. Các báo cáo cũ được giữ nguyên tên trong thư mục này; không diễn giải PASS cũ thành xác nhận hiện tại.

## Tên và phạm vi chuẩn

| Trục | Toàn phạm vi | Git diff |
| --- | --- | --- |
| Code | `tnx-review-code-global` | `tnx-review-code` |
| UI | `tnx-review-ui-global` | `tnx-review-ui` |
| Bảo mật | `tnx-review-security-global` | `tnx-review-security` |
| i18n | `tnx-i18n-audit-global` | `tnx-i18n-audit` |
| Phân quyền | `tnx-permission-audit-global` | `tnx-permission-audit` |

**Review plan:** chỉ dùng `tnx-review-plan`, kiểm đủ mọi case của plan mục tiêu; báo cáo tại `docs/audit/plan/`, không chia Git/global.

- `global`: chỉ dùng hậu tố `-global` cho code/UI/security/i18n/permission; kiểm toàn bộ inventory của trục, kể cả PASS/ngoài diff. Không lấy pending hoặc vài mẫu thay toàn bộ.
- Review tên gốc (không hậu tố) kiểm Git diff: đủ staged/unstaged so với HEAD và untracked chưa ignore, cả rename/delete, caller/common/API bị tác động. Nếu không có thay đổi phù hợp, lưu Không có thay đổi và dừng; không tự chuyển global.
- Người dùng giới hạn phạm vi thì ghi rõ phạm vi thực tế. Chat review code/UI/security/i18n/permission không nêu mode dùng tên gốc; yêu cầu toàn hệ thống dùng -global. `tnx-review-plan` luôn kiểm toàn bộ case của plan mục tiêu, không phụ thuộc Git và không tự quét mọi plan; thiếu file mục tiêu thì hỏi.
- Review UI, review source toàn hệ thống và full test suite là các việc khác nhau. Chỉ chạy test liên quan nếu chưa được ủy quyền full suite; `tnx-commit-push` cho phép đầy đủ cổng CI, không tự cho phép full E2E/ghi production.

## Chuẩn bị và ghi nhận

1. Đọc rule, source, tài liệu module/common; đọc báo cáo gần nhất cùng trục/phạm vi và finding/case cũ còn liên quan. Lập inventory, trạng thái ban đầu và điều kiện kiểm trước khi kết luận.
2. Xác định môi trường, công cụ, quyền/tài khoản mẫu, dữ liệu local/E2E, DB local và dependency đã có. Không in secret hoặc tự cài dependency. Thiếu điều kiện: ghi Chưa kiểm và cách chuẩn bị, tiếp tục phần độc lập.
3. Tạo báo cáo theo [mẫu review](review-template.md) tại `<trục>/<global|git-diff>/YYYY-MM-DD-HH-mm-ss.md` (review plan dùng `plan/YYYY-MM-DD-HH-mm-ss.md`), giờ Asia/Saigon; thêm hậu tố nếu trùng, không ghi đè lượt cũ. Các review khác (như review skill/rule) dùng trục riêng `skills`, `rules` cùng cấu trúc.
4. Ghi tiến độ sau mỗi nhóm: đã đọc/đã chạy/đã mở UI, bằng chứng, finding và phần chưa kiểm. Lưu ảnh/trace đã loại dữ liệu nhạy cảm trong thư mục `artifacts/` cạnh báo cáo khi cần; không commit video/log lớn hoặc secret.
5. Mỗi finding có ID ổn định và liên kết lượt trước; phân biệt Mở/Đã sửa chờ tái kiểm/Đã tái kiểm đạt/Chưa kiểm/Không áp dụng. Chỉ đóng finding khi có bằng chứng mới. Không bịa kết quả, không chỉ dựa test common hoặc PASS cũ.
6. Kết thúc cập nhật bảng lượt audit dưới đây và link báo cáo trong câu trả lời. Tracker tập trung tại [code-audit-tracker.md](code-audit-tracker.md); chỉ mark-checked file/trục đã kiểm đủ. UI/plan không tự đóng các trục khác.

## Các lượt audit mới

| Ngày | Trục/phạm vi | Báo cáo | Kết quả và giới hạn |
| --- | --- | --- | --- |
| 04/12/2026 | code/git-diff | [Giờ server, timezone hệ thống và CI](code/git-diff/2026-12-04-03-24-04.md) | Cấm giờ thiết bị, đồng bộ rule/docs và common clock; 1.939 test BE + 10 subtest, 1.523 test FE, đủ CI đạt; kiểm lệch đồng hồ và 3 timezone, chưa kiểm UI thật |
| 04/12/2026 | code/git-diff | [Kiểm CI trước commit/push](code/git-diff/2026-12-04-01-57-04.md) | Đủ 4 pha CI đạt: 1.939 test BE + 10 subtest, 1.511 test FE, OpenAPI/migration/API types, lint/typecheck/build; sửa lint/format và regression test registry; không chạy E2E, không đóng các audit đang chờ |
| 03/12/2026 | code/global | [Docstring/JSDoc toàn project](code/global/2026-12-03-21-57-22.md) | Kiểm tĩnh 2.770 file; sửa tài liệu trong 1.728 file nguồn và sinh lại API types; checker cấu trúc còn 0, kiểm cả handler bọc useCallback; AST không đổi. Mypy mở rộng còn 6 lỗi có sẵn ở fixture/factory; không kiểm runtime/UI |
| 03/12/2026 | code/global | [Review nhanh docstring và quy ước](code/global/2026-12-03-19-59-32.md) | Quét AST 2.726 file; sửa lỗi locale và tài liệu 18 khai báo/5 file; 35 test đạt. Lượt fix tiếp theo bổ sung 16 khai báo/6 file, AST giữ nguyên, lint/typecheck đạt; còn cảnh báo ngoài phạm vi sửa nhanh, chưa kiểm UI/runtime tích hợp |
| 02/12/2026 | code/global | [Review code toàn hệ thống](code/global/2026-12-02-18-21-10.md) | Đang thực hiện; inventory 3477 file, đã sửa/tái kiểm các nhóm auth, HTTP, journal, R2, CSV, Portal, tệp, metadata/AI và dialog; chưa hoàn tất global |
| 02/12/2026 | code/global | [Review code toàn hệ thống](code/global/2026-12-02-06-26-26.md) | Đang thực hiện; inventory ban đầu 3.295 file, không báo đạt cho phần chưa kiểm |
| 01/12/2026 | security/global | [Bảo mật toàn hệ thống](security/global/2026-12-01-21-01-55.md) | 410 endpoint; sửa 5 finding, 571 BE + lô feed/schema 19, 56 FE; tích hợp ngoài dùng mock, không full suite |
| 01/12/2026 | ui/global | [UI toàn hệ thống](ui/global/2026-12-01-20-39-18.md) | 134 route; 196 biến thể tĩnh, 7 chi tiết, 38 lượt bấm tab; sửa analytics initializer và overflow mobile; còn cảnh báo script và workflow chưa kiểm đủ |
| 01/12/2026 | i18n/global | [i18n toàn hệ thống](i18n/global/2026-12-01-19-53-05.md) | Inventory 1.578 file, 4.232 khóa/locale; sửa 3 finding; có test/UI, còn phần chưa kiểm đầy đủ |
| 01/12/2026 | permission/global | [Phân quyền toàn hệ thống](permission/global/2026-12-01-19-53-05.md) | Inventory 1.610 file, 50 catalog, 410 endpoint; sửa 4 finding quyền; chưa đủ ma trận UI mọi màn/vai trò |
| 01/12/2026 | skills/git-diff | [Rút gọn tên skill và review plan](skills/git-diff/2026-12-01-simplify-skill-names.md) | 18 skill; xóa commit-demo, review mặc định bỏ hậu tố, review plan độc lập |
| 01/12/2026 | skills/global | [Chuẩn hóa bộ skill và kho audit](skills/global/2026-12-01-review-skills.md) | Rà 20 entrypoint, 6 quy trình chuyên môn, scope, registry/mirror; xem báo cáo để biết cổng CI và giới hạn |

- **Review chuyên trách tự sửa theo skill**: UI/security/i18n/permission và review plan giữ hợp đồng sửa/tái kiểm riêng. Hai skill review code là ngoại lệ: mặc định rà tĩnh, tự sửa lỗi đơn giản và báo lỗi phức tạp; không tự mở rộng kiểm thử.

- Artifact `.json`/`.txt`/`.log`/`.csv` trong `docs/audit/` chỉ lưu local qua `.gitignore`, không đưa lên Git; giữ báo cáo Markdown. File đã tracked thì bỏ theo dõi đúng đường dẫn và giữ bản local.
