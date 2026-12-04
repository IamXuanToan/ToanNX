---
name: tnx-review-plan
description: "Review đầy đủ mọi case của plan được giao trong ToanNX: đối chiếu rule/source, kiến trúc, dữ liệu, quyền, bảo mật, free-tier, UI, test, tài liệu và edge case. Không chia Git diff/global; đọc toàn bộ plan cùng caller/contract liên quan và lưu kết quả docs/audit. Tự sửa hết lỗi xác nhận được trong plan và tái kiểm trước khi hoàn tất."
metadata:
  review-axis: plan
  review-completion: fix-all-and-recheck
  review-scope: plan
---

# Review plan đầy đủ

Gọi `$tnx-review-plan` (Codex) hoặc `/tnx-review-plan` (Claude). Đọc toàn bộ plan được giao và kiểm đủ case theo ma trận, kể cả phần không thay đổi trong Git; không dựa tracker PASS để bỏ qua case. Không có bản git-diff hay global.

## Chốt plan và chuẩn bị

- Lấy file/nhóm plan từ yêu cầu hoặc ngữ cảnh đang làm. Nếu không xác định được, hỏi file plan cần review; không tự chọn plan mới nhất hoặc quét tất cả docs/plans.
- Đọc rule, source, docs, caller/contract liên quan và báo cáo trước đó. Chuẩn bị inventory các phần/case: BE, FE, DB/migration, quyền, bảo mật, free-tier, i18n, UI/state, test, triển khai và edge case.
- Đọc [quy trình chuyên môn](references/review-workflow.md) và [ma trận case](references/review-plan-matrix.md). Kiểm tính đúng và đủ, mâu thuẫn nội tại, tác động tới hệ thống hiện tại; không bịa bằng chứng hoặc hứa tìm hết lỗi từ một lượt đọc lướt.

## Lưu và tái kiểm

- Tạo `docs/audit/plan/YYYY-MM-DD-HH-mm-ss.md` (Asia/Saigon, không ghi đè) theo `docs/audit/review-template.md`; ghi plan mục tiêu, inventory case, báo cáo/finding cũ, nguồn đối chiếu và phần chưa kiểm.
- Mỗi finding có ID, vị trí plan, rule/source file:dòng, tác động, hướng sửa và kết quả tái kiểm. Cập nhật tiến độ từng nhóm case; Không áp dụng phải có lý do.
- Tự sửa hết lỗi xác nhận được trong plan, không hỏi lại có muốn sửa; không tự triển khai ứng dụng, ghi production, chạy full suite/E2E hoặc Git. Đối chiếu lại mọi case bị ảnh hưởng sau sửa.
- Lưu kết luận Đạt/Cần bổ sung/Không đạt theo đúng plan đã kiểm, cập nhật index docs/audit/README.md và dẫn link khi trả lời. Không đánh PASS các trục ứng dụng chỉ từ review plan.

## Điều kiện hoàn tất bắt buộc

- Review là kiểm → sửa → tái kiểm trong cùng task. Phải sửa hết lỗi đã xác nhận trong phạm vi, mọi mức độ, gồm finding cũ còn tái hiện, lỗi mới và hồi quy do bản sửa; cập nhật test/tài liệu/caller liên quan. Không chỉ liệt kê lỗi, để TODO, hẹn vòng sau hoặc hỏi lại có muốn sửa không.
- Đi hết inventory và lặp đến khi không còn finding xác nhận được chưa sửa, mọi bản sửa đã có bằng chứng tái kiểm đạt. Không lấy mở route, đọc source, lint xanh hoặc kiểm vài mẫu thay cho kiểm đầy đủ; không tự thu hẹp phạm vi, kết thúc vì đã sửa vài lỗi hoặc thiếu thời gian.
- Chủ động chuẩn bị/khắc phục môi trường local, dữ liệu mẫu, tài khoản và công cụ có sẵn để kiểm tiếp. Chỉ tạm dừng phần phụ thuộc khi có chặn thực tế vượt quyền hoặc thiếu thông tin không thể suy ra sau khi đã thử cách an toàn; tiếp tục phần độc lập, ghi bằng chứng và yêu cầu đúng điều kiện còn thiếu. Khi đó task là **CHƯA HOÀN TẤT**, không phải bàn giao đạt hay chấp nhận để lại lỗi. Không bịa kết quả, vượt quyền, ghi production, thêm dependency, chạy full suite/E2E hay thao tác Git ngoài ủy quyền.
