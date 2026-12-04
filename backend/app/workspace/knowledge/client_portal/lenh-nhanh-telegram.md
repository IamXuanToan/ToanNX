# Lệnh nhanh và Telegram

## Bảng lệnh Telegram/Web và ý nghĩa dữ liệu

| Lệnh Việt / alias | Tác dụng | Không làm |
| --- | --- | --- |
| /hom_nay /today | Xem công việc hôm nay theo quyền | Không tự đánh dấu hoàn thành |
| /sap_toi /upcoming | Xem dịch vụ sắp hạn | Không tự gia hạn/trả tiền |
| /chi_tieu /spending | Xem tổng chi theo kỳ mặc định | Không kiểm số dư ngân hàng |
| /thiet_bi /assets | Xem thiết bị/bảo hành | Không tự mở phiếu sửa chữa |
| /nhac_viec /remind | Lệnh nhắc việc theo cú pháp được công bố | Không bỏ qua field cần hỏi |
| /xoa_lich_su /clear | Dọn lịch sử hội thoại sau luồng xác nhận UI tương ứng | Không xóa dữ liệu nghiệp vụ |
| /tro_giup /help | Xem hướng dẫn lệnh | Không cấp quyền dùng tool |

## Thứ tự các cài đặt ảnh hưởng chat Telegram

Công tắc chung `chatbot_enabled=false` dừng chatbot Web/Telegram; `telegram_ai_enabled=false` chỉ dừng kênh
chat Telegram khi công tắc chung vẫn bật. Cấu hình bot ENV, chat đã đăng ký/liên kết, quyền người gửi và
chính sách nhóm còn được kiểm độc lập. Bật một cờ không bỏ qua các điều kiện còn lại. Thông báo tự động và
bản tin không dùng công tắc chatbot chung; bot vẫn có thể gửi thông báo dù hội thoại đã tắt.

## Hội thoại mẫu Telegram trong nhóm có nhiều người

Người A hỏi dữ liệu cá nhân → phải dùng tài khoản đã liên kết của A. Người B không bấm thay nút chọn dành
cho A hoặc xác nhận xóa thay A. Nếu A chưa liên kết, không lấy owner của nhóm làm người dùng dự phòng.
Chính sách OWNER_ONLY/ALL_MEMBERS/DISABLED giới hạn theo code; tên nhóm hay lời tự nhận "tôi là chủ nhóm"
không đủ chứng cứ. Dữ liệu riêng tư chỉ được đưa theo kênh/chính sách thực tế, không hứa luôn gửi DM thành công.

## Câu hỏi tự do, callback cũ và yêu cầu đang xử lý

ForceReply giúp trả lời câu nhập tự do; nút callback chỉ đại diện lựa chọn đã hỏi. Khi yêu cầu đang xử lý,
không gửi liên tiếp nhiều câu xác nhận gia hạn/xóa để ép bot trả nhanh. Nếu phản hồi báo hết hạn nút/không
đúng người, quay lại câu hỏi hiện tại. Nếu quản trị tắt chatbot lúc job còn xếp hàng, worker kiểm lại công tắc
và không thực hiện lệnh/tool; tin trạng thái cũ được báo yêu cầu chưa xử lý theo luồng gửi hiện có.

## Chat Telegram không trả thông tin: phân biệt bốn loại lỗi

Không phản hồi có thể do công tắc/kênh tắt hoặc điều kiện nhóm; báo thiếu liên kết/quyền là lỗi định danh/phạm
vi; lệnh nhanh được nhưng AI lỗi là nhánh model/provider; đã lưu nhưng chưa nhận tin là nhánh giao thông báo.
Thu thập câu yêu cầu, kênh riêng/nhóm, thời điểm và thông báo lỗi để hỗ trợ; không xin token, cookie hay secret.
Chatbot không có công cụ đọc log production nên không tự chẩn đoán chắc chắn một nguyên nhân khi chưa có bằng chứng.

## Lệnh nhanh 0 token
Gõ trên Web hoặc Telegram, không tốn lượt AI: `/hom_nay` (việc hôm nay), `/sap_toi` (dịch vụ sắp gia hạn), `/chi_tieu`
(chi tiêu tháng), `/thiet_bi` (thiết bị và bảo hành), `/nhac_viec`, `/xoa_lich_su` (xóa lịch sử chat, không xóa dữ liệu),
`/tro_giup`. Alias tiếng Anh: `/today`, `/upcoming`, `/spending`, `/assets`, `/remind`, `/clear`, `/help`.

## Chat với trợ lý qua Telegram
Hệ thống dùng một Bot Telegram chung. Liên kết chat riêng bằng nút Start có mã tại Hồ sơ → Tài khoản liên kết;
`/xac_minh` chỉ xác nhận trạng thái đã liên kết. Thêm nhóm nhận tin ở Hồ sơ → Thông báo. Trong nhóm: bot phản hồi
khi được nhắc tên/trả lời hoặc mọi tin nếu quyền thực tế cho phép; số tiền có thể bị ẩn. Mỗi người chỉ dùng quyền
và dữ liệu của tài khoản đã liên kết của mình, không thao tác dữ liệu chủ nhóm. Câu hỏi lựa chọn hiện nút bấm
inline gắn với người hỏi; câu hỏi nhập tự do có thể trả lời bằng tin nhắn.

## Trạng thái kết nối Telegram

Hướng dẫn đăng ký và liên kết Bot chung còn lại sau tải trang. Bấm gửi thử chỉ xếp hàng; giao diện theo dõi riêng đã gửi/thất bại. Bot xác nhận vào đúng chat vừa liên kết. Không tạo Bot token riêng cho từng tài khoản.


## Liên kết và quyền người gửi trong nhóm

Vào Hồ sơ → Tài khoản liên kết → Telegram để liên kết chat riêng và bấm Start xác minh. Mỗi Telegram ID chỉ gắn một tài khoản. Trong nhóm, Trợ lý dùng quyền và dữ liệu cá nhân của chính người gửi đã liên kết, không dùng dữ liệu của chủ phòng. Chưa liên kết hoặc thiếu quyền Trợ lý thì cần xác minh/cấp quyền trước. Bot trả lời đang xử lý ngay và sửa tin thành kết quả. Kiểm quyền bot ở phần nhóm Telegram; nhận mọi tin cần quyền gửi và đọc mọi tin.
Khi chat cần nhập tự do, bot gửi câu hỏi mới có ô trả lời riêng (`ForceReply`) và dọn tin “đang xử lý” sau khi gửi thành công. Trả lời thông thường cập nhật chính tin trạng thái. Trong nhóm, chỉ người gửi yêu cầu được bấm lựa chọn dành cho mình.

## Chat riêng Telegram và nhóm nhận thông báo là hai cấu hình

Liên kết Telegram cá nhân xác định tài khoản của người gửi khi chat; thêm nhóm nhận thông báo xác định nơi
giao thông báo theo cấu hình. Có nhóm nhận tin không tự liên kết mọi thành viên vào tài khoản chủ nhóm.
Mỗi người cần liên kết tài khoản riêng trước khi thao tác dữ liệu của mình. Không yêu cầu Bot token trong chat,
không hướng dẫn tạo Bot riêng vì hệ thống chỉ dùng Bot chung do môi trường máy chủ cấu hình.

## Câu trả lời ngắn và nút lựa chọn Telegram

"8h", "2027", "3 ngày" tiếp tục câu hỏi đang chờ của đúng người gửi trong đúng hội thoại.
Nút inline mang ngữ cảnh người hỏi; không dùng nút của người khác để xác nhận/xóa. Khi nút cũ hết hiệu lực,
trả lời câu hỏi hiện tại hoặc mở lại yêu cầu, không bấm lặp hàng loạt. Tin "đang xử lý" chỉ là trạng thái chờ,
không chứng minh tool đã tạo bản ghi; kết quả cuối cùng mới xác nhận thao tác.

## Telegram không phản hồi: thứ tự kiểm tra phía người dùng

Kiểm tra đúng Bot và đã bấm Start; xác minh liên kết tại Hồ sơ; thử `/tro_giup` trong chat riêng.
Nếu lệnh nhanh trả nhưng câu tự nhiên lỗi, mô tả rõ thời điểm/yêu cầu để kiểm AI, không kết luận do Telegram.
Trong nhóm, thử nhắc tên Bot hoặc trả lời tin Bot theo chế độ nhóm; kiểm quyền gửi/đọc tin của Bot.
Chat không đọc token, webhook hay log vận hành; hướng dẫn Admin kiểm trang quản trị nếu các bước trên chưa đủ.

## Xóa lịch sử chat và sự khác nhau giữa Web với Telegram

`/xoa_lich_su` hoặc `/clear` xóa lịch sử hội thoại theo luồng hiện tại, không xóa nhắc việc, dịch vụ hay dữ liệu
đã tạo. Không hứa xóa mọi bản sao tin nhắn trên Telegram. Bản ghi dữ liệu cá nhân dùng chung tài khoản,
nhưng ngữ cảnh hội thoại phụ thuộc kênh/phòng; sang kênh khác nên nêu tên mục để tra cứu thay vì mặc định nhớ
"cái vừa tạo" từ cuộc chat khác. Muốn xóa bản ghi phải dùng quy trình xóa hai bước riêng.
