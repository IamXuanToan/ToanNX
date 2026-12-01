---
name: tnx-permission-audit-global
description: "Review toàn hệ thống về permission cho ToanNX; kiểm đủ inventory, tự sửa lỗi xác nhận được theo quyền của workflow, lưu bằng chứng và tái kiểm case cũ trong docs/audit. Chỉ dùng phạm vi global, không tự đổi chế độ; cập nhật skill không phải lệnh chạy audit."
metadata:
  review-axis: permission
  review-scope: global
---

# Review permission — global

Gọi `$tnx-permission-audit-global` (Codex) hoặc `/tnx-permission-audit-global` (Claude). Biến thể **global**, trục **permission**; ưu tiên giới hạn tường minh của người dùng và không báo đạt toàn hệ thống khi chỉ kiểm phần được giới hạn.

## Phạm vi

Toàn bộ inventory của trục permission, kể cả đã PASS hoặc ngoài diff; không lấy tracker pending để thu hẹp.

1. Đọc `docs/audit/README.md`, tracker và báo cáo gần nhất cùng trục/phạm vi. PASS cũ chỉ là lịch sử; phải tái xác nhận finding/case cũ còn liên quan.
2. Xác minh Git root/HEAD, đọc diff đủ staged/unstaged/untracked/rename/delete; ghi tập đầu vào và lý do mở rộng tới caller/common. Global lập inventory đầy đủ trước khi rà, không lấy vài mẫu thay toàn bộ.
3. Chuẩn bị rule/docs/source, môi trường local/E2E, DB, tài khoản/quyền và dữ liệu mẫu/công cụ cần thiết cho trục. Thiếu điều kiện ghi Chưa kiểm, tiếp tục phần độc lập; không bịa kết quả từ đọc code hoặc lint.

## Thực hiện và lưu kết quả

Đọc đầy đủ [quy trình chuyên môn](references/review-workflow.md) và thực hiện trong phạm vi trên.

- Trước khi kiểm, tạo `docs/audit/permission/global/YYYY-MM-DD-HH-mm-ss.md` (Asia/Saigon, tránh ghi đè) theo `docs/audit/review-template.md`. Ghi cả lượt không có diff, không có phát hiện hoặc bị chặn. Cập nhật tiến độ sau từng nhóm.
- Mỗi finding có ID ổn định, file:dòng/màn/tab, bước tái hiện, kỳ vọng/thực tế, mức tác động, bằng chứng, hướng sửa và kết quả tái kiểm. Tái chạy case cũ liên quan; chưa đọc/chưa mở UI/chưa chạy test ghi Chưa kiểm, không dùng PASS cũ thay bằng chứng hiện tại.
- Sửa lỗi xác nhận được trong quyền của workflow; review plan chỉ sửa plan khi người dùng yêu cầu sửa. Chạy hồi quy liên quan, kiểm UI thật khi cần và lưu bằng chứng sau sửa. Không tự mở rộng full suite/E2E, ghi production hoặc Git.
- Lưu báo cáo, thêm link vào bảng lượt audit trong `docs/audit/README.md`, dẫn link khi trả lời; nêu inventory đã kiểm/chưa kiểm, lỗi còn mở và điều kiện cần chuẩn bị. UI/plan không tự đóng dấu các trục khác; chỉ mark-checked đúng file/trục đã kiểm đủ.
