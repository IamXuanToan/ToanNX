---
name: tnx-permission-audit
description: "Review theo Git diff về permission cho ToanNX; kiểm đủ inventory, bắt buộc sửa hết lỗi xác nhận được và tái kiểm đến khi đạt, lưu bằng chứng và tái kiểm case cũ trong docs/audit. Chỉ dùng phạm vi git-diff, không tự đổi chế độ; cập nhật skill không phải lệnh chạy audit."
metadata:
  review-axis: permission
  review-completion: fix-all-and-recheck
  review-scope: git-diff
---

# Review permission — git-diff

Gọi `$tnx-permission-audit` (Codex) hoặc `/tnx-permission-audit` (Claude). Biến thể **git-diff**, trục **permission**; ưu tiên giới hạn tường minh của người dùng và không báo đạt toàn hệ thống khi chỉ kiểm phần được giới hạn.

## Phạm vi

Đủ staged + unstaged so với HEAD và code/plan untracked chưa ignore, gồm rename/delete và caller/callee/common/API tác động. Không có diff phù hợp: lưu báo cáo Không có thay đổi rồi dừng, không tự chuyển global.

1. Đọc `docs/audit/README.md`, tracker và báo cáo gần nhất cùng trục/phạm vi. PASS cũ chỉ là lịch sử; phải tái xác nhận finding/case cũ còn liên quan.
2. Xác minh Git root/HEAD, đọc diff đủ staged/unstaged/untracked/rename/delete; ghi tập đầu vào và lý do mở rộng tới caller/common. Global lập inventory đầy đủ trước khi rà, không lấy vài mẫu thay toàn bộ.
3. Chuẩn bị rule/docs/source, môi trường local/E2E, DB, tài khoản/quyền và dữ liệu mẫu/công cụ cần thiết cho trục. Thiếu điều kiện ghi Chưa kiểm, tiếp tục phần độc lập; không bịa kết quả từ đọc code hoặc lint.

## Thực hiện và lưu kết quả

Đọc đầy đủ [quy trình chuyên môn](../tnx-permission-audit-global/references/review-workflow.md) và thực hiện trong phạm vi trên.

- Trước khi kiểm, tạo `docs/audit/permission/git-diff/YYYY-MM-DD-HH-mm-ss.md` (Asia/Saigon, tránh ghi đè) theo `docs/audit/review-template.md`. Ghi cả lượt không có diff, không có phát hiện hoặc bị chặn. Cập nhật tiến độ sau từng nhóm.
- Mỗi finding có ID ổn định, file:dòng/màn/tab, bước tái hiện, kỳ vọng/thực tế, mức tác động, bằng chứng, hướng sửa và kết quả tái kiểm. Tái chạy case cũ liên quan; chưa đọc/chưa mở UI/chưa chạy test ghi Chưa kiểm, không dùng PASS cũ thay bằng chứng hiện tại.
- Bắt buộc sửa hết lỗi xác nhận được theo điều kiện hoàn tất bên dưới. Chạy hồi quy liên quan, kiểm UI thật khi cần và lưu bằng chứng sau sửa. Không tự mở rộng full suite/E2E, ghi production hoặc Git.
- Lưu báo cáo, thêm link vào bảng lượt audit trong `docs/audit/README.md`, dẫn link khi trả lời; nêu inventory đã kiểm/chưa kiểm, lỗi còn mở và điều kiện cần chuẩn bị. UI/plan không tự đóng dấu các trục khác; chỉ mark-checked đúng file/trục đã kiểm đủ.

## Điều kiện hoàn tất bắt buộc

- Review là kiểm → sửa → tái kiểm trong cùng task. Phải sửa hết lỗi đã xác nhận trong phạm vi, mọi mức độ, gồm finding cũ còn tái hiện, lỗi mới và hồi quy do bản sửa; cập nhật test/tài liệu/caller liên quan. Không chỉ liệt kê lỗi, để TODO, hẹn vòng sau hoặc hỏi lại có muốn sửa không.
- Đi hết inventory và lặp đến khi không còn finding xác nhận được chưa sửa, mọi bản sửa đã có bằng chứng tái kiểm đạt. Không lấy mở route, đọc source, lint xanh hoặc kiểm vài mẫu thay cho kiểm đầy đủ; không tự thu hẹp phạm vi, kết thúc vì đã sửa vài lỗi hoặc thiếu thời gian.
- Chủ động chuẩn bị/khắc phục môi trường local, dữ liệu mẫu, tài khoản và công cụ có sẵn để kiểm tiếp. Chỉ tạm dừng phần phụ thuộc khi có chặn thực tế vượt quyền hoặc thiếu thông tin không thể suy ra sau khi đã thử cách an toàn; tiếp tục phần độc lập, ghi bằng chứng và yêu cầu đúng điều kiện còn thiếu. Khi đó task là **CHƯA HOÀN TẤT**, không phải bàn giao đạt hay chấp nhận để lại lỗi. Không bịa kết quả, vượt quyền, ghi production, thêm dependency, chạy full suite/E2E hay thao tác Git ngoài ủy quyền.
