---
name: tnx-review-plan
description: "Review đầy đủ mọi case của plan được giao trong ToanNX: đối chiếu rule/source, kiến trúc, dữ liệu, quyền, bảo mật, free-tier, UI, test, tài liệu và edge case. Không chia Git diff/global; đọc toàn bộ plan cùng caller/contract liên quan và lưu kết quả docs/audit. Chỉ sửa plan khi người dùng yêu cầu sửa."
metadata:
  review-axis: plan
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
- Chỉ sửa plan khi được yêu cầu sửa; không tự triển khai ứng dụng, ghi production, chạy full suite/E2E hoặc Git. Đối chiếu lại mọi case bị ảnh hưởng sau sửa.
- Lưu kết luận Đạt/Cần bổ sung/Không đạt theo đúng plan đã kiểm, cập nhật index docs/audit/README.md và dẫn link khi trả lời. Không đánh PASS các trục ứng dụng chỉ từ review plan.
