---
name: tnx-permission-audit-git-diff
description: "Review theo Git diff về permission cho ToanNX; kiểm đủ inventory, tự sửa lỗi xác nhận được theo quyền của workflow, lưu bằng chứng và tái kiểm case cũ trong docs/audit. Chỉ dùng phạm vi git-diff, không tự đổi chế độ; cập nhật skill không phải lệnh chạy audit."
metadata:
  review-axis: permission
  review-scope: git-diff
---

# Review permission — git-diff

Gọi `$tnx-permission-audit-git-diff` (Codex) hoặc `/tnx-permission-audit-git-diff` (Claude). Biến thể **git-diff**, trục **permission**; ưu tiên giới hạn tường minh của người dùng và không báo đạt toàn hệ thống khi chỉ kiểm phần được giới hạn.

## Phạm vi

Đủ staged + unstaged so với HEAD và code/plan untracked chưa ignore, gồm rename/delete và caller/callee/common/API tác động. Không có diff phù hợp: lưu báo cáo Không có thay đổi rồi dừng, không tự chuyển global.

1. Đọc `docs/audit/README.md`, tracker và báo cáo gần nhất cùng trục/phạm vi. PASS cũ chỉ là lịch sử; phải tái xác nhận finding/case cũ còn liên quan.
2. Xác minh Git root/HEAD, đọc diff đủ staged/unstaged/untracked/rename/delete; ghi tập đầu vào và lý do mở rộng tới caller/common. Global lập inventory đầy đủ trước khi rà, không lấy vài mẫu thay toàn bộ.
3. Chuẩn bị rule/docs/source, môi trường local/E2E, DB, tài khoản/quyền và dữ liệu mẫu/công cụ cần thiết cho trục. Thiếu điều kiện ghi Chưa kiểm, tiếp tục phần độc lập; không bịa kết quả từ đọc code hoặc lint.

## Thực hiện và lưu kết quả

Đọc đầy đủ [quy trình chuyên môn](../tnx-permission-audit-global/references/review-workflow.md) và thực hiện trong phạm vi trên.

- Trước khi kiểm, tạo `docs/audit/permission/git-diff/YYYY-MM-DD-HH-mm-ss.md` (Asia/Saigon, tránh ghi đè) theo `docs/audit/review-template.md`. Ghi cả lượt không có diff, không có phát hiện hoặc bị chặn. Cập nhật tiến độ sau từng nhóm.
- Mỗi finding có ID ổn định, file:dòng/màn/tab, bước tái hiện, kỳ vọng/thực tế, mức tác động, bằng chứng, hướng sửa và kết quả tái kiểm. Tái chạy case cũ liên quan; chưa đọc/chưa mở UI/chưa chạy test ghi Chưa kiểm, không dùng PASS cũ thay bằng chứng hiện tại.
- Sửa lỗi xác nhận được trong quyền của workflow; review plan chỉ sửa plan khi người dùng yêu cầu sửa. Chạy hồi quy liên quan, kiểm UI thật khi cần và lưu bằng chứng sau sửa. Không tự mở rộng full suite/E2E, ghi production hoặc Git.
- Lưu báo cáo, thêm link vào bảng lượt audit trong `docs/audit/README.md`, dẫn link khi trả lời; nêu inventory đã kiểm/chưa kiểm, lỗi còn mở và điều kiện cần chuẩn bị. UI/plan không tự đóng dấu các trục khác; chỉ mark-checked đúng file/trục đã kiểm đủ.
