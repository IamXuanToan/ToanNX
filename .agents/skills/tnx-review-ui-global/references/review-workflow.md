# Quy trình chuyên môn dùng chung

Áp dụng **Điều kiện hoàn tất bắt buộc** trong SKILL.md: sửa hết lỗi đã xác nhận, tái kiểm và đi đủ inventory trước khi kết thúc; báo cáo tiến độ không thay cho hoàn tất.

Đọc sau SKILL entrypoint và docs/audit/README.md. Entrypoint chốt global hoặc git-diff; các yêu cầu kiểm toàn diện dưới đây áp dụng trong inventory đó, không cho phép tự đổi phạm vi. Mọi review phải lưu báo cáo docs/audit, không chỉ trả chat.

# Rà giao diện từng màn hình và từng tab

Gọi `$tnx-review-ui` trong Codex hoặc `/tnx-review-ui` trong Claude Code. Đây là workflow kiểm UI thật có sửa lỗi xác nhận được. Khi chỉ được yêu cầu tạo/cập nhật skill này thì không bắt đầu audit ứng dụng.

## 1. Nạp ngữ cảnh và inventory

Đọc rule, source, tài liệu module và dùng phạm vi từ SKILL entrypoint. Lập inventory route/navigation/quyền/template/tab trước khi bấm. Không tự chuyển chế độ vì thiếu diff, tài khoản hoặc môi trường. Ghi tiến độ từng nhóm, chưa kiểm ghi rõ lý do.

## 2. Chuẩn bị kiểm tra có thể lặp lại

- Đọc `playwright-cli` trước khi mở UI thật, `web-design-guidelines` khi rà UX/accessibility, `vercel-react-best-practices` khi rà/sửa React; `ui-ux` khi cần sửa bố cục. Khi sửa test, đọc `vitest` hoặc `playwright-best-practices`. Đọc rule backend/quyền/file riêng tư khi luồng chạm các phần đó.
- Dùng server local/E2E và dữ liệu mẫu, tài khoản có quyền phù hợp; tra hướng dẫn và công cụ seed có sẵn trước khi hỏi tài khoản. Không ghi bí mật vào báo cáo. Chỉ đọc trên production; mọi thao tác tạo/sửa/xóa để kiểm dùng dữ liệu kiểm thử local, ghi lại và dọn đúng các bản ghi mình tạo.
- Ghi URL, phiên bản code, môi trường, vai trò, locale và viewport. Kiểm API thật để xác nhận lưu/reload; mock chỉ dùng cho trạng thái khó tái hiện, ghi rõ mock và phần tích hợp chưa kiểm. Backend test chỉ PostgreSQL local với `--reuse-db`.

## 3. Đi từng màn, mở từng tab

Thực hiện quy trình tại `docs/rules/frontend.md` mục **Rà UI theo màn hình và tab**, ghi kết quả theo từng hàng inventory:

1. Mở màn bằng điều hướng thật và URL trực tiếp. Kiểm tiêu đề, breadcrumb, menu, quyền truy cập, trạng thái tải/rỗng/lỗi và dữ liệu có thể hiển thị. Trang động dùng ID mẫu hợp lệ; các template/loại trang khác nhau phải có hàng riêng.
2. Liệt kê rồi **bấm từng tab thực tế**, gồm tab lồng, tab ẩn theo loại dữ liệu/quyền và tab lịch sử nếu có. Kiểm nội dung tải đúng, trạng thái active, URL `?tab=...`, F5, Quay lại và nút hành động cố định. Tab chưa mở được ghi “Chưa kiểm” kèm lý do; không lấy số tab trong DOM làm bằng chứng đã đi hết.
3. Mở các dialog, dropdown, shortcut danh mục và phần mở rộng của từng màn. Kiểm tab trong dialog, cuộn thân, footer, focus, Tab/Enter/Escape, nháp khi hủy/lỗi và chống gửi trùng. Form kiểm dữ liệu đủ/tối thiểu/sai, lưu rồi tải lại; xóa chỉ bản ghi kiểm thử đã tạo.
4. Với bảng, kiểm tìm kiếm, lọc, sort, phân trang, F5 giữ query, chọn nhiều và thao tác hàng loạt khi có. Kiểm nút Xem/Sửa/Xóa và nhánh thiếu quyền; scope tài nguyên cá nhân vẫn phải đúng.
5. Chụp ảnh ở desktop và mobile (khoảng 375–390px), light/dark, mở ảnh bằng công cụ xem ảnh và soi tràn/cắt chữ/chồng lấn/ảnh gãy/cuộn sai. Kiểm vi/en và vai trò liên quan theo ma trận; ghi riêng biến thể chưa kiểm, không suy ra đạt từ một locale hoặc tài khoản Admin.
6. Theo dõi console, lỗi JavaScript và request/response Network từng bước; phân biệt lỗi ứng dụng với cảnh báo dev. Kiểm API Client hiển thị trong Network, không request lặp vô hạn hay lỗi 4xx/5xx không xử lý. Không suy ra hiệu năng từ cảm giác.

## 4. Sửa, tái kiểm và bàn giao

- Mỗi lỗi có màn/tab, thao tác tái hiện, kỳ vọng/thực tế, file:dòng và bằng chứng ảnh/network. Tự sửa lỗi đã xác nhận đúng rule và common; báo tác động sớm nếu lan nhiều file hoặc đổi contract. Không đổi giao diện theo sở thích chưa có căn cứ.
- Thêm/cập nhật test hồi quy đúng luồng lỗi. Chạy format/lint/typecheck và test liên quan; kiểm UI toàn hệ thống không tự cho phép chạy full suite, full E2E hay commit/push. Sau sửa, làm lại đúng bước và chụp/xem ảnh mới ở trạng thái từng lỗi.
- Cập nhật docs liên quan và `audit_tracker.py mark-changed --files ...` khi sửa source/doc. Ghi tiến độ sau từng nhóm module để có thể tiếp tục audit dài; không đánh PASS trục code/security/i18n/permission chỉ từ kiểm UI.
- Báo số màn/tab/biến thể trong phạm vi, số đã kiểm/chưa kiểm, lỗi đã sửa/còn lại, bằng chứng và lệnh test. Chỉ ghi “Đạt” khi đã thao tác thật đủ phạm vi của hàng đó. Môi trường hoặc quyền bị chặn: ghi rõ hàng chưa kiểm, tiếp tục phần độc lập, không báo toàn hệ thống đạt.
