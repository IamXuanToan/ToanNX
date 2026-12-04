# Rà tĩnh code theo rule, bug và lỗ hổng

Áp dụng cho hai skill code; phạm vi do SKILL.md chốt. Review tự sửa lỗi đơn giản trong phạm vi; lỗi phức tạp báo hướng xử lý, không biến thành chiến dịch sửa/kiểm thử toàn ứng dụng.

## 1. Xác định đầu vào

- Đọc rule always_on, rule theo đường dẫn và phần docs liên quan. Không nạp toàn bộ tài liệu/skill UI, test, performance hoặc security audit chỉ vì file có giao diện hay xác thực.
- Git diff: đọc staged/unstaged/untracked và caller cần thiết. Global: lập inventory theo module/layer, quét tĩnh toàn phạm vi rồi đọc sâu luồng rủi ro/kết quả nghi vấn. Dùng graph có sẵn để định vị nếu hữu ích; không dựng lại graph chỉ để review.
- Báo cáo/tracker cũ là tham khảo. Không chạy lại mọi case cũ hoặc mở vòng audit mới khi chưa có thay đổi liên quan.

## 2. Đọc và kết luận

Dùng [bảng câu hỏi tĩnh](review-matrix.md) theo phần liên quan. Kiểm docstring/comment/DRY qua [checklist](documentation-dry-checklist.md). Nguồn đầy đủ là `docs/rules/` và `docs/common-catalog.md`.

Ưu tiên bug làm crash/sai dữ liệu, lỗ hổng quyền/owner/secret/input, contract BE–FE, kiến trúc và quy ước. Với shortcode, đối chiếu source common/caller/API theo `docs/rules/frontend.md`; không kiểm CRUD thật từng caller. Đọc import, nhánh lỗi, xử lý async/transaction/cache và test có sẵn để hiểu ý định.

Chỉ kết luận lỗi khi có lập luận từ code hoặc đầu ra phân tích tĩnh rõ. Finding gồm file:dòng, điều kiện gây lỗi, tác động, rule liên quan và hướng sửa. Không nâng nghi vấn chưa xác minh thành lỗ hổng chắc chắn. Lỗi quy ước lặp lại được gộp theo mẫu kèm vị trí/số lượng từ scan.

## 3. Giữ giới hạn công việc

### Lỗi đơn giản được tự sửa

Nguyên nhân và bản sửa phải rõ từ source, cục bộ, ít rủi ro, giữ contract API/dữ liệu và kiến trúc. Ví dụ: import hoặc tên biến sai, nhánh điều kiện hiển nhiên, typo/comment không đi vào OpenAPI, dùng lại hằng/common đã có mà không đổi công dụng. Không đánh giá độ đơn giản chỉ bằng số dòng.

Thay đổi quyền/xác thực, mã hóa, giao dịch tiền, webhook, file riêng tư, schema/migration, contract công khai hoặc nhiều caller có rủi ro không mặc nhiên là lỗi đơn giản. Cần quyết định nghiệp vụ, refactor lan rộng, môi trường QA hay ma trận kiểm thử thì ghi finding/hướng sửa và giữ phạm vi review.

Sau mỗi bản sửa nhỏ, đọc lại và chạy format/lint/phân tích tĩnh đúng file; chỉ chạy test liên quan khi cần xác nhận hành vi và môi trường sẵn có. Không tạo test hàng loạt hoặc dựng QA để đóng một finding. Nếu không thể kiểm chứng gọn và an toàn, báo Chưa sửa/Chưa xác minh thay vì đoán.


- Tự sửa lỗi đơn giản theo tiêu chí trên; không tự refactor lớn, đổi contract hoặc sửa test không liên quan. Docstring view/HTTP ảnh hưởng OpenAPI không coi là typo thuần; nếu được giao sửa thì sinh API types theo rule.
- Không dựng server/DB, tạo tài khoản/dữ liệu QA, mở browser, chụp ảnh, đo hiệu năng hoặc giả lập tấn công. Chỉ làm khi người dùng yêu cầu rõ công việc đó.
- Không bắt buộc một ma trận runtime cho mỗi file/caller/quyền/locale/theme. Phần chưa kiểm runtime là giới hạn của rà tĩnh, không làm task kéo dài hoặc bị chặn.
- Không lan sang module độc lập sau khi đã đủ dữ kiện kết luận finding. Một lượt rà có phạm vi xác định; không lặp kiểm–sửa–phát hiện mới vô hạn.
- Nếu yêu cầu bao gồm sửa lỗi, chỉ sửa các finding trong phạm vi đã giao và chạy kiểm tra tối thiểu liên quan theo rule repo. Không coi quyền sửa là quyền chạy toàn bộ UI/E2E hoặc dựng chiến dịch audit khác.

## 4. Báo cáo và điểm dừng

Lưu báo cáo ngắn tại đường dẫn SKILL.md yêu cầu và dẫn link trong `docs/audit/README.md`. Ghi rõ phạm vi đã quét, nơi đã đọc sâu, finding theo mức độ và giới hạn. Không viết báo cáo kiểm thử dài cho lượt chỉ review code.

Hoàn tất khi đã thực hiện lượt rà tĩnh trong phạm vi và báo kết quả. Có finding phức tạp chưa sửa vẫn là review hoàn tất sau khi đã xử lý lỗi đơn giản; tách rõ trạng thái review và trạng thái sửa lỗi. Nếu không thấy lỗi, ghi Không phát hiện qua rà tĩnh trong phạm vi đã nêu, không suy ra ứng dụng đã chạy đúng. Tracker chỉ đóng trục code cho source thực sự đã kiểm và ghi phương pháp rà tĩnh; không buộc kiểm động mới được hoàn tất.
