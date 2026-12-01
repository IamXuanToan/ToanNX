# Kho audit và tái kiểm ToanNX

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
| 01/12/2026 | skills/git-diff | [Rút gọn tên skill và review plan](skills/git-diff/2026-12-01-simplify-skill-names.md) | 18 skill; xóa commit-demo, review mặc định bỏ hậu tố, review plan độc lập |
| 01/12/2026 | skills/global | [Chuẩn hóa bộ skill và kho audit](skills/global/2026-12-01-review-skills.md) | Rà 20 entrypoint, 6 quy trình chuyên môn, scope, registry/mirror; xem báo cáo để biết cổng CI và giới hạn |
