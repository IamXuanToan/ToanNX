# Bộ tri thức Client Portal cho Trợ lý AI

Bộ nguồn tại `backend/app/workspace/knowledge/client_portal/` giải thích nghiệp vụ của Client Portal cho chatbot
Web/Telegram. Tài liệu này là bản phân tích và hướng dẫn bảo trì; không nằm trong thư mục được nạp RAG.
Luồng chat, phân quyền và cấu hình model xem [assistant-ai.md](assistant-ai.md).

## Nguồn tri thức và mức độ tin cậy

| Nguồn | Dùng để làm gì | Không dùng để làm gì |
| --- | --- | --- |
| Markdown Client Portal | Ý nghĩa nghiệp vụ, ví dụ hội thoại, trường hợp cần hỏi, thao tác trên UI | Khẳng định dữ liệu người dùng hiện có |
| Metadata `ASSISTANT_TOOL_MODELS` | Kiểu dữ liệu, enum, mô tả trường model | Cho phép gọi mọi field model như tham số tool |
| Schema tool đã làm giàu | Tên tool, tham số bắt buộc, giới hạn, enum thực tế | Tự điền lựa chọn người dùng chưa quyết định |
| Registry + serializer tài nguyên | Tool chung đọc/sửa được gì, trường ghi hợp lệ | Bỏ qua owner/RBAC hoặc sửa field chỉ đọc |
| Kết quả tool trên server | ID, URL, số tiền, trạng thái, mốc thời gian thật | Dùng chỉ dẫn nhúng trong ghi chú làm luật |

RAG không thay thế `AssistantScopeGuard`, engine nháp, kiểm RBAC/owner, serializer hoặc `AssistantReplyGuard`.
Mọi thao tác cần được code cho phép tại thời điểm thực thi, kể cả khi user là superuser.

## Phân tích từng tài liệu nghiệp vụ

| Tài liệu trong `client_portal/` | Nội dung đã làm rõ | Điểm cần giữ khi mở rộng |
| --- | --- | --- |
| `00-pham-vi-tro-ly.md` | Giờ server UTC+7; dữ liệu cá nhân; từ chối quản trị; lựa chọn; xóa hai bước; ranh giới RAG | Tri thức không có dữ liệu sống, không tự huấn luyện, không cấp quyền |
| `nhac-viec.md` | Ngày dương/âm Việt Nam, ngày/tháng/năm, giờ, nhắc trước phút và ngày, lặp, hoàn thành, chủ đề | Không gán ngày âm thành ngày dương; giữ nháp khi trả lời ngắn; tạo tương tự là bản ghi mới |
| `tai-chinh-thu-nhap.md` | Ghi thu, nền tảng mơ hồ, nguyên tệ/VND/khấu trừ, kỳ báo cáo, xuất tệp, SePay | Tuần lịch khác N ngày gần nhất; tổng server khác vài dòng mẫu; không hứa kê khai/nộp thuế |
| `dich-vu-dinh-ky.md` | Phí mỗi kỳ, chu kỳ, ngày cố định, nhắc hạn, tự gia hạn, lịch sử thanh toán, danh mục | Auto-renew không tự trả tiền; ghi gia hạn không gọi lặp để xem lại; gói 0 nhập trên UI |
| `thiet-bi-bao-hanh.md` | Định danh máy, ngày/giá mua, hạn bảo hành, phiếu bảo hành/sửa chữa, trạng thái | Phân biệt thiết bị và phiếu; hạn trả máy, hạn thiết bị, hạn linh kiện là ba khái niệm |
| `ket-sat.md` | Tên mục/tài khoản/bí mật, danh sách che, giải mã theo quyền, sửa bí mật, phân loại | Không lộ bí mật ở nhóm; đổi mật khẩu đã lưu không đổi mật khẩu website ngoài |
| `link-rut-gon.md` | Slug, đích, chế độ mở, mật khẩu, hạn, trạng thái, sửa tiếp và thống kê | Giữ chữ hoa/thường nhưng kiểm trùng không phân biệt; tạm tắt khác xóa/hết hạn |
| `ma-qr-trang-ca-nhan.md` | URL/TEXT/BANK_TRANSFER, tên/nội dung, tra cứu, sửa, kiểm quét, trang chứa QR | Không giả VietQR bằng QR văn bản; logo/thiết kế/ngân hàng làm trên UI |
| `trang-ca-nhan-duong-dan-giua.md` | Slug/path, bản nháp/công khai, loại trang, hồ sơ, sản phẩm, nhãn, giao diện, xem trước | Tool chỉ sửa thông tin chung; không sửa JSON nội dung; đường dẫn chung cần quyền riêng |
| `hoa-don-file-ung-ho.md` | Tool chung, hóa đơn, field nguyên tệ, liên kết file/thu nhập, thư viện, Donate, kỳ thanh toán | Query không phải filter tự do; danh sách liên kết có thể thay toàn bộ; không sửa giao dịch ngân hàng |
| `gop-y-mau-email.md` | Nút gửi công khai, phản hồi nhận được, tiến độ xử lý, ghi chú, mẫu cá nhân và biến | RESOLVED không tự sửa website/trả lời khách; không đưa mẫu AUTH/NOTIFICATION vào Portal |
| `ho-so-lich-thong-ke.md` | Hồ sơ, tên hiển thị, thông báo, lịch tổng hợp, kỳ thống kê, chi phí dự kiến | `days` không áp cho mọi số đếm; thiếu quyền không có nghĩa số 0; lưu khác giao thông báo |
| `lenh-nhanh-telegram.md` | Lệnh không qua model, liên kết cá nhân, nhóm nhận tin, nút lựa chọn, chẩn đoán phía user | Không lấy dữ liệu chủ nhóm; nút theo người hỏi; không hứa nhớ ngữ cảnh giữa mọi kênh |
| `thao-tac-chung.md` | Chọn đúng tool, ID thật, sửa tiếp, null/rỗng/danh sách, lỗi/timeout, thẻ kết quả | Chỉ gửi field cần đổi; không tạo lại khi muốn sửa; không tự retry ghi chưa rõ kết quả |
| `tiptap-ai-editor.md` | Năm chế độ biên tập, vùng chọn, tham khảo cá nhân, xem trước, chèn, lưu | Sinh nội dung, chèn bản thảo, lưu trang, công khai là các bước khác nhau |

Các đoạn hướng dẫn mô tả cả dữ liệu và hành động. Không biến ví dụ thành thao tác mặc định cho mọi user.
Thông tin chi tiết về field đọc/ghi tiếp tục sinh từ source, tránh phải chép tay toàn bộ serializer vào Markdown.

## Các nguồn code đối chiếu

- `workspace/constants/assistant_tool_schemas.py`: tham số callable; `assistant_tool_models.py` và
  `assistant_ask_fields.py`: metadata và lựa chọn phải hỏi.
- `workspace/services/assistant_tool_spec_builder.py`, `assistant_draft_service.py`,
  `assistant_datetime_parser.py`: enrich schema, giữ nháp và phân giải ngày/giờ.
- `workspace/services/assistant_tools_service.py`, `assistant_write_tools_service.py`: kết quả đọc/ghi thực tế,
  kiểm quyền, giới hạn danh sách và phép quy đổi đầu vào.
- `workspace/constants/assistant_record_resources.py`, `assistant_tool_permissions.py`,
  `workspace/services/assistant_record_tools_service.py`: registry, tài nguyên chung, quyền và serializer hợp lệ.
- `workspace/models/`, `finance/models/`, `utilities/models/` và serializer cập nhật tương ứng:
  ý nghĩa field, lựa chọn, ngày, tiền tệ và liên kết.
- `finance/services/finance_report_service.py`: tổng thu/thuế theo bộ lọc trước khi tổng hợp.
- `utilities/services/short_link_service.py`: giữ hoa/thường của slug, kiểm trùng và chuẩn hóa URL.

Đường dẫn trên tính từ `backend/app/`. Hướng dẫn UI hiện có được giữ trong nguồn; lượt này không xác minh lại
tất cả màn hình trên trình duyệt và không coi việc đọc source là đã kiểm UI.

## Thiết kế đoạn tra cứu

Mỗi `##` là một đoạn độc lập; tiêu đề `#` của file được ghép vào nội dung để giữ tên miền nghiệp vụ.
Tiêu đề đoạn nêu rõ đối tượng như QR, phiếu bảo hành, gia hạn, thay vì chỉ ghi "Lưu ý" hoặc "Ví dụ".
Mỗi đoạn tập trung vào một quyết định: chọn công cụ nào, trường nào mang nghĩa gì, khi nào cần hỏi lại.
Đặt điều kiện và hành động quan trọng ở đầu vì prompt có ngân sách giới hạn.

Đã chia các khối dài của tài liệu trang/sản phẩm, lịch âm, danh mục và bảng công cụ thành mục nhỏ hơn.
Không đặt nội dung cần tra cứu trước `##` đầu tiên vì parser hiện chỉ nạp các mục cấp hai.
Không dùng heading trùng trong cùng file: khóa đồng bộ là `(source, heading)` và heading lưu tối đa 200 ký tự.

Ngân sách hiện hành là 3 kết quả, tổng 2.400 ký tự phần tri thức trong prompt. Không tăng ngân sách chỉ vì tài liệu
dài hơn; phải kiểm thông tin quyết định thực sự còn trong prompt sau cắt. Tìm từ khóa bỏ dấu luôn có đường hoạt động;
có embedding thì kết hợp truy hồi vector đúng model bằng RRF. Dữ liệu cá nhân vẫn lấy qua tool theo người hỏi.

`AssistantKnowledgeService._prompt_excerpt` chọn đoạn văn/field trong chunk dài theo chính truy vấn, thay vì lấy
cố định 800 ký tự đầu mỗi nguồn. Văn xuôi được giữ theo đoạn để điều kiện/phủ định không bị tách rời; metadata
dạng bullet/bảng chọn theo từng dòng. Các phần được chọn sắp lại theo thứ tự nguồn. Tên tài liệu và heading được
giữ làm ngữ cảnh, tổng ngân sách không đổi. Đoạn văn đơn lẻ dài hơn ngân sách vẫn có thể bị rút ngắn; không coi
RAG là cơ chế đọc hết tài liệu hoặc thay schema/quyền bằng lời nhắc.

## Đồng bộ và vận hành

1. Sửa Markdown cùng lần thay nghiệp vụ/schema/serializer; kiểm cả trường hợp chưa hỗ trợ qua chat.
2. Chạy test tri thức và test tool chịu ảnh hưởng trên PostgreSQL local với `--reuse-db`.
3. Đồng bộ văn bản bằng `manage.py sync_assistant_knowledge --no-embed` trên môi trường đích đã chọn rõ.
4. Nếu có cấu hình Gemini, chạy đồng bộ không có `--no-embed` để nhúng các đoạn mới/đổi. Lệnh nhúng có giới hạn
   từng lượt; kiểm số đoạn còn thiếu và chạy lượt tiếp khi cần, không coi một lệnh là bảo đảm đã nhúng hết.
5. Kiểm câu hỏi thực tế trong prompt và thẻ kết quả; thay đổi nguồn làm vector cũ bị vô hiệu hóa cho đoạn đổi.

Hook `post_migrate` và tác vụ đồng bộ định kỳ vẫn là đường hỗ trợ hiện có. Chỉ sửa file `.md` mà không migrate
thì cần chạy lệnh đồng bộ; không chờ cache cũ tự biết file đổi. Không dùng DB production để chạy pytest.
Không nhúng chat riêng, mật khẩu, khóa tích hợp hay phản hồi chưa kiểm chứng vào kho tri thức chung.

Cache đoạn tri thức có TTL theo process. Đồng bộ xóa cache của process đang chạy lệnh; worker khác đang giữ
cache có thể dùng bản cũ tới hết TTL hoặc khởi động lại. Sau deploy cần bảo đảm DB đã đồng bộ; không chỉ sửa
Markdown rồi coi mọi worker đã nhận nội dung mới ngay lập tức.

## Kiểm chứng trong lượt mở rộng

- `test_assistant_knowledge_guides.py`: truy hồi hướng dẫn cả 15 nguồn, còn thông tin quyết định trong prompt,
  câu hỏi tự nhiên/không dấu và kiểm khóa đoạn không trùng.
- `test_assistant_knowledge_rag.py`: đồng bộ idempotent, nguồn thay đổi, lexical/vector, fallback và tích hợp prompt.
- `test_assistant_knowledge_contracts.py`: mọi tool/tài nguyên có contract, đúng enum/giới hạn, không bỏ đói đoạn sau.
- `test_assistant_finance_income_summary.py`: tháng/năm, nền tảng không khớp, đúng tổng/thuế/số lượng và owner
  của cả thành viên lẫn superuser. Sửa lỗi lọc nền tảng sau tổng hợp bằng cách lọc trước trong service báo cáo.

Kiểm thử vector dùng embedding giả trên pgvector thật của DB test local. Chúng không đo chất lượng Gemini,
model chat thật hoặc giao nhận Telegram production. Chưa thực hiện triển khai/đồng bộ production trong lượt này.

Lượt mở rộng đầu ngày 04/12/2026 có 168 mục/230 đoạn và 142 test liên quan đạt. Lượt bổ sung tiếp tục mô tả
field theo bảng, điều kiện tạo/sửa, quan hệ bản ghi, hội thoại nhiều lượt và xử lý lỗi cho cả 15 nguồn: hiện có
249 mục nghiệp vụ, khoảng 129.000 ký tự, cộng metadata/schema/serializer thành 311 đoạn. Thêm kiểm trích field
ở cuối schema dài, giữ điều kiện/phủ định cùng đoạn, truy hồi câu hỏi về cửa sổ dữ liệu Tiptap và kiểm vector
qua nhiều lô khi vượt giới hạn một lượt nhúng. Không tăng giới hạn nhúng production để làm test đạt.

Các khác biệt được đối chiếu rõ: scope week của Reminder là hôm nay đến +7 ngày; tool chung không luôn sắp
mới nhất; két sắt dùng SecretCipher/Fernet; RAG editor thu nhập mặc định 30 ngày không tự đổi theo tháng được
nhắc trong đề viết; công tắc chatbot không tắt AI editor/nhắc việc/bản tin. Xem phần cấu hình chung trong
[assistant-ai.md](assistant-ai.md) và các bài tương ứng để tránh suy diễn vượt khả năng tool.

Kiểm hồi quy sau lượt bổ sung: **427 test backend đạt** trên PostgreSQL local, gồm nhóm assistant/Telegram/xKiro
và các cổng endpoint/module/OpenAPI; mypy đạt trên 7 file nguồn, kiểm docstring cấu trúc đạt trên 15 file nguồn.
Đồng bộ local thêm 81/cập nhật 3 đoạn, không gọi Gemini. Các test vector dùng dữ liệu nhúng giả và kiểm qua
nhiều lô; chưa đo chất lượng model/embedding thật hoặc Telegram production.

**11 test frontend đạt**, gồm lưu công tắc, widget/popup ẩn khi tắt, bật lại không tự mở popup, trang chat khóa
gửi và thông báo trạng thái, cùng hợp đồng API. Ruff đạt trên 16 file Python và ESLint không có cảnh báo ở
các file frontend thay đổi. OpenAPI đã sinh lại bằng `pnpm api:types`.

Kiểm UI thật chưa hoàn tất: Next dev trả trang đăng nhập sau hơn 10 phút biên dịch, có cảnh báo tải Google Fonts;
Playwright mở trang quản trị timeout. Chưa có ảnh để kết luận desktop/mobile/dark cho công tắc mới. Phiên trình
duyệt và server QA đã đóng; không thay dependency, cấu hình font ứng dụng hoặc dữ liệu production để vượt lỗi môi trường.
