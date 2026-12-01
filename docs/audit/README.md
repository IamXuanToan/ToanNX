# Kho audit và tái kiểm ToanNX

Mọi review (code, UI, bảo mật, i18n, phân quyền, plan và bộ skill/rule) phải lưu kết quả tại `docs/audit/`, kể cả không có phát hiện, không có diff hoặc môi trường bị chặn. Không chỉ trả kết quả trong chat. Các báo cáo cũ được giữ nguyên tên trong thư mục này; không diễn giải PASS cũ thành xác nhận hiện tại.

## Tên và phạm vi chuẩn

| Trục | Toàn phạm vi | Git diff |
| --- | --- | --- |
| Code | `tnx-review-code-global` | `tnx-review-code-git-diff` |
| UI | `tnx-review-ui-global` | `tnx-review-ui-git-diff` |
| Bảo mật | `tnx-review-security-global` | `tnx-review-security-git-diff` |
| i18n | `tnx-i18n-audit-global` | `tnx-i18n-audit-git-diff` |
| Phân quyền | `tnx-permission-audit-global` | `tnx-permission-audit-git-diff` |
| Plan | `tnx-review-plan-global` | `tnx-review-plan-git-diff` |

- `global`: lập inventory toàn bộ đối tượng của trục, kể cả PASS/ngoài diff. Plan global kiểm toàn bộ `docs/plans/` và source/contract liên quan; UI global đi mọi màn/tab/template/biến thể trong inventory. Không được lấy pending hoặc kiểm vài mẫu thay cho toàn bộ.
- `git-diff`: đủ staged/unstaged so với HEAD và untracked chưa ignore, cả rename/delete; lần tới caller/callee/common/API/từ điển/quyền/plan bị tác động. Ghi base SHA, đầu vào và lý do đưa từng phần vào phạm vi. Nếu không có thay đổi phù hợp, lưu báo cáo Không có thay đổi và dừng, không tự chuyển global.
- Người dùng giới hạn phạm vi rõ thì ưu tiên yêu cầu đó, ghi tên phạm vi thực tế; không báo “global đạt” nếu chỉ kiểm một module. Chat không nêu mode chọn git-diff; yêu cầu “toàn hệ thống/toàn repo” chọn global. Không giữ skill tên gốc mơ hồ hoặc tạo bản alias trùng.
- Review UI, review source toàn hệ thống và full test suite là các việc khác nhau. Chỉ chạy test liên quan nếu chưa được ủy quyền full suite; `tnx-commit-push` cho phép đầy đủ cổng CI, không tự cho phép full E2E/ghi production.

## Chuẩn bị và ghi nhận

1. Đọc rule, source, tài liệu module/common; đọc báo cáo gần nhất cùng trục/phạm vi và finding/case cũ còn liên quan. Lập inventory, trạng thái ban đầu và điều kiện kiểm trước khi kết luận.
2. Xác định môi trường, công cụ, quyền/tài khoản mẫu, dữ liệu local/E2E, DB local và dependency đã có. Không in secret hoặc tự cài dependency. Thiếu điều kiện: ghi Chưa kiểm và cách chuẩn bị, tiếp tục phần độc lập.
3. Tạo báo cáo theo [mẫu review](review-template.md) tại `<trục>/<global|git-diff>/YYYY-MM-DD-HH-mm-ss.md`, giờ Asia/Saigon; thêm hậu tố nếu trùng, không ghi đè lượt cũ. Các review khác (như review skill/rule) dùng trục riêng `skills`, `rules` cùng cấu trúc.
4. Ghi tiến độ sau mỗi nhóm: đã đọc/đã chạy/đã mở UI, bằng chứng, finding và phần chưa kiểm. Lưu ảnh/trace đã loại dữ liệu nhạy cảm trong thư mục `artifacts/` cạnh báo cáo khi cần; không commit video/log lớn hoặc secret.
5. Mỗi finding có ID ổn định và liên kết lượt trước; phân biệt Mở/Đã sửa chờ tái kiểm/Đã tái kiểm đạt/Chưa kiểm/Không áp dụng. Chỉ đóng finding khi có bằng chứng mới. Không bịa kết quả, không chỉ dựa test common hoặc PASS cũ.
6. Kết thúc cập nhật bảng lượt audit dưới đây và link báo cáo trong câu trả lời. Tracker tập trung tại [code-audit-tracker.md](code-audit-tracker.md); chỉ mark-checked file/trục đã kiểm đủ. UI/plan không tự đóng các trục khác.

## Các lượt audit mới

| Ngày | Trục/phạm vi | Báo cáo | Kết quả và giới hạn |
| --- | --- | --- | --- |
| 01/12/2026 | skills/global | [Chuẩn hóa bộ skill và kho audit](skills/global/2026-12-01-review-skills.md) | Rà 20 entrypoint, 6 quy trình chuyên môn, scope, registry/mirror; xem báo cáo để biết cổng CI và giới hạn |
