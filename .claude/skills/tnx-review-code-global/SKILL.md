---
name: tnx-review-code-global
description: "Rà tĩnh code toàn repo: đối chiếu rule, tìm bug và lỗ hổng có căn cứ, báo file:dòng và hướng sửa. Tự sửa lỗi đơn giản, cục bộ và ít rủi ro; báo lỗi phức tạp, không tự mở rộng test/UI."
metadata:
  review-axis: code
  review-scope: global
  review-execution: static-with-small-fixes
  review-completion: report-and-small-fixes
---

# Review code — global

Nhiệm vụ là kiểm code có đúng rule, có bug hoặc lỗ hổng hay không và báo kết quả. Đọc [quy trình rà tĩnh](references/review-workflow.md); tự sửa lỗi đơn giản theo tiêu chí trong quy trình, không tự chuyển thành refactor, audit UI hoặc chiến dịch kiểm thử.

## Phạm vi

Quét tĩnh inventory source toàn repo theo module/layer. Đọc sâu các luồng rủi ro và vị trí công cụ báo nghi vấn; ghi riêng phần đã quét và đã đọc. Không lấy việc mở tay từng file hoặc kiểm động từng caller làm điều kiện hoàn tất.

## Cách làm và kết thúc

- Đọc rule liên quan và source/caller đủ để kết luận; dùng phân tích tĩnh chỉ đọc nếu hữu ích. Ưu tiên correctness, quyền/owner, đầu vào, dữ liệu bí mật và kiến trúc.
- Mỗi phát hiện có mức độ, file:dòng, rule/hành vi sai, lập luận từ code và hướng sửa ngắn. Tách nghi vấn chưa xác nhận; gộp lỗi quy ước lặp lại thay vì viết hàng trăm mục giống nhau.
- Tự sửa lỗi đơn giản đã rõ từ source, cục bộ, ít rủi ro, giữ contract/kiến trúc; ví dụ sai import/tên biến, điều kiện hiển nhiên, comment nhỏ hoặc dùng lại hằng/common sẵn. Ghi rõ Đã sửa trong báo cáo. Lỗi nhạy cảm/phức tạp báo riêng; xem tiêu chí ở quy trình.
- Sau sửa kiểm tra tối thiểu đúng file; test liên quan chỉ khi cần xác nhận hành vi. Không mặc định dựng DB/server/tài khoản QA, mở browser, tạo hàng loạt test hay lập ma trận CRUD/locale/theme/quyền.
- Lưu báo cáo ngắn vào `docs/audit/code/global/YYYY-MM-DD-HH-mm-ss.md`, thêm link vào `docs/audit/README.md`. Nêu phạm vi và giới hạn; không tuyên bố đã kiểm runtime.
- Hoàn tất sau lượt rà, sửa lỗi đơn giản và báo cáo, kể cả còn finding phức tạp chưa sửa. Không tự mở rộng sửa lớn, full suite hay UI audit; chỉ làm khi được giao rõ.
- Cập nhật skill không phải lệnh chạy review. Không thao tác Git, thêm dependency hoặc ghi production.
