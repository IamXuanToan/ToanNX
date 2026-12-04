# Rà tĩnh docstring, comment và DRY

Nguồn chuẩn: `docs/rules/common.md` §4, backend và frontend. Mục tiêu là phát hiện vi phạm trong phạm vi review; tự sửa typo/comment đơn giản, không mở rộng thành viết lại toàn bộ docstring hoặc refactor.

- Có thể dùng `python scripts/check-code-docs.py --files ...`; global có thể quét `--all`. Đây là phân tích AST chỉ đọc, không import/chạy ứng dụng. Phân biệt kết quả scan cấu trúc với đánh giá ý nghĩa khi đọc source.
- Đối chiếu signature của hàm/helper đang phân tích với Args/@param, Returns/@returns và lỗi/side effect quan trọng; kiểm comment có giải thích đúng logic khó.
- Đối chiếu constants/route/key cùng vai trò và common có sẵn. Không gộp hai contract độc lập chỉ vì cùng chuỗi.
- Gộp lỗi lặp lại theo loại, dẫn vị trí và số lượng khi có scan; không lập checklist thủ công từng symbol làm điều kiện hoàn tất toàn repo.
- Báo file:dòng, phần thiếu/sai và hướng sửa. Sau sửa nhỏ chỉ format/lint/check đúng file; không sinh API types hoặc chạy test nếu không ảnh hưởng contract/hành vi.
- Với sửa nhỏ đã được phép hoặc nhiệm vụ sửa được giao riêng: áp lint/format/check và kiểm tra liên quan; docstring view/HTTP thay đổi thì sinh API types theo rule backend. Áp dụng gọn cho finding đang sửa, không biến thành rà/sửa lại toàn repo.
