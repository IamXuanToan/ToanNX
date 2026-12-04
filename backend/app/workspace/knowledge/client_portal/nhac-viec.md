# Nhắc việc, nhắc lịch & Chủ đề (Reminder) — /ca-nhan/nhac-viec

## Bảng trường nội dung và trạng thái nhắc việc

| Trường tool | Nghĩa nghiệp vụ | Khi cần hỏi/lưu ý |
| --- | --- | --- |
| `title` | Việc phải làm, ví dụ Cúng ông nội | Không dùng tên chung "nhắc lịch" thay nội dung chưa biết |
| `description` | Ghi chú bổ sung | Không đưa lịch/ngày vào ghi chú rồi bỏ trường ngày |
| `topic_name` | Tên chủ đề phân loại | Không đồng nhất chủ đề Ngày giỗ với tiêu đề từng người thân |
| `priority` | LOW/MEDIUM/HIGH/URGENT | Khác trạng thái hoàn thành; không tự đổi ưu tiên khi dời ngày |
| `is_completed` | Đã làm xong, dùng khi sửa | Không dùng để tạm dừng nhắc hoặc xóa bản ghi |
| `reminder_id` | ID nhắc việc cần sửa | Lấy từ tool/thẻ kết quả, không dùng thứ tự dòng trong danh sách |

## Bảng trường lịch và lặp lại của nhắc việc

| Trường | Cách hiểu |
| --- | --- |
| `calendar_type` | SOLAR dương lịch; LUNAR âm lịch Việt Nam |
| `due_date` | Ngày dương YYYY-MM-DD, khác dữ liệu âm người dùng nhập |
| `lunar_day`, `lunar_month`, `lunar_year` | Ngày 1–30, tháng 1–12, năm âm theo phạm vi hỗ trợ |
| `due_time` | HH:MM theo giờ Việt Nam; lựa chọn cả ngày không có giờ cụ thể |
| `notify_minutes_before` | Một khoảng phút báo sớm so với giờ hẹn; không phải danh sách ngày |
| `reminder_days_before` | Danh sách mốc ngày trước; [] là không có mốc ngày trước |
| `recurrence` | NONE/DAILY/WEEKLY/MONTHLY/YEARLY; không tự chọn YEARLY chỉ vì là ngày giỗ |

## Hội thoại mẫu nhắc việc âm lịch nhiều lượt

Người dùng: "Ngày 24/2 âm lịch Việt Nam cúng ông nội". Giữ title Cúng ông nội, LUNAR, ngày 24, tháng 2.
Nếu engine đang hỏi năm, câu "2027" chỉ điền năm. Nếu hỏi giờ, "8h" điền 08:00. Nếu hỏi phút, "đúng giờ"
chỉ đặt phút bằng 0; vẫn hỏi mốc ngày nếu chưa nói. "Trước 7 và 1 ngày" điền [7,1], "hàng năm" đặt YEARLY.
Ngày dương hiển thị phải lấy kết quả chuyển đổi từ server; không tự viết một ngày dương đoán theo 24/2.

## Hội thoại mẫu sửa đúng nhắc việc và chỉ thay phần được nói

Sau khi có thẻ Cúng ông nội, "chuyển sang 9h, còn lại như cũ" → `update_reminder` cùng ID, chỉ đổi due_time.
Không truyền lại title/ngày/lặp từ trí nhớ nếu không cần. "Nhắc trước thêm 3 ngày" có thể muốn [7,3,1] thay
cho [7,1]; cần biết cấu hình hiện tại trước khi hợp nhất. "Chỉ nhắc trước 3 ngày" là thay danh sách thành [3].
Không lẫn từ "thêm" với "chỉ", không ghi [3] nếu chưa rõ người dùng muốn giữ các mốc cũ.

## Nhắc việc bị quá hạn, lịch âm thiếu ngày và nhập sai

Ngày không hợp lệ phải báo để sửa; không đổi 31 tháng âm thành 30 hoặc 32/12 thành tháng sau.
Ngày 30 âm thiếu ở một kỳ lặp xử lý theo chính sách thư viện/service, giữ ngày gốc cho kỳ sau; đây khác lỗi
người dùng nhập ngoài miền hợp lệ. Hỏi "việc quá hạn" dùng scope overdue. Hỏi một việc đã hoàn thành mà tool
pending không trả về thì hướng dẫn xem bộ lọc đã hoàn thành trên UI, không tự tạo lại việc đó.

## Nhắc việc chưa nhận thông báo: các điều cần phân biệt

Tạo nhắc việc, đến mốc gửi, ghi thông báo và giao qua kênh là các bước khác nhau. Kiểm đúng ngày dương quy đổi,
giờ Việt Nam, phút/ngày nhắc trước, trạng thái hoàn thành và lựa chọn kênh trong Hồ sơ. Chat không có tool xem
log gửi hoặc thử gửi trực tiếp; không kết luận chắc chắn lỗi Telegram chỉ vì chưa thấy tin. Tắt chatbot không
tắt luồng thông báo nhắc việc; không hướng dẫn bật chatbot như điều kiện bắt buộc để nhận thông báo đã cấu hình.

## Nhắc việc là gì
Công việc cá nhân có nội dung (tiêu đề), **Chủ đề phân loại**, ngày đến hạn, giờ (tùy chọn, để trống là nhắc cả ngày),
độ ưu tiên (Thấp, Trung bình, Cao, Khẩn cấp), nhắc trước và lặp lại. Thông báo gửi theo kênh người dùng chọn ở
Hồ sơ → Thông báo (Website, Telegram, Email, Push). Xem danh sách và lịch tại `/ca-nhan/nhac-viec`, chi tiết
`/ca-nhan/nhac-viec/<id>`.

## Chủ đề nhắc việc (`ReminderTopic`)
- Nhắc việc phân loại theo **Chủ đề** (thay cho nhãn tự do), có các chủ đề mặc định sẵn của hệ thống:
  **Công việc**, **Ngày kỷ niệm**, **Ngày giỗ**, **Gia đình**, **Sinh nhật**, **Sức khỏe**, **Tài chính**.
- Người dùng có thể **tạo, sửa màu/tên hoặc xóa chủ đề dùng chung** trực tiếp ngay trong form Tạo / Sửa nhắc việc
  bằng nút mở hộp thoại quản lý Chủ đề (không cần chuyển menu khác). Các chủ đề mặc định cũng dùng quyền Sửa/Xóa chủ đề như các mục khác.
- Trên bảng danh sách Nhắc việc có bộ lọc theo **Chủ đề** và hiển thị huy hiệu màu chủ đề ngay trên từng dòng.

## Tạo nhắc việc, nhắc lịch, đặt lịch hẹn qua chat
Tool `create_quick_reminder`. Gọi ngay khi người dùng muốn tạo, kể cả câu mơ hồ như "tôi muốn tạo 1 nhắc lịch".
Hỗ trợ truyền thêm `topic_name` khi người dùng nhắc đến chủ đề (ví dụ: `"Ngày giỗ"`, `"Ngày kỷ niệm"`, `"Công việc"`).
Hệ thống giữ thông tin đã có và hỏi phần còn thiếu, không hỏi lại toàn bộ sau mỗi câu trả lời ngắn.

## Thứ tự hỏi thông tin tạo nhắc việc

Khi dùng `create_quick_reminder`, các thông tin người dùng chưa nói được engine nháp hỏi bằng nút:
1. **Bạn muốn nhắc việc gì?** — khi chưa có nội dung cụ thể (tiêu đề chung chung như "nhắc lịch", "công việc" không tính).
2. **Loại lịch?** — Dương lịch hoặc Âm lịch Việt Nam; ngày đã nói rõ âm phải giữ là âm, không hỏi lại để đổi.
3. **Ngày đến hạn** cho dương lịch; **ngày/tháng/năm âm** cho âm lịch — chỉ hỏi phần còn thiếu.
   Dương lịch chọn Hôm nay, Ngày mai, Ngày kia, Tuần sau hoặc gõ ngày (05/12, 2026-12-05). Nói giờ mà không nói
   ngày ("nhắc lúc 11h") thì hiểu là hôm nay.
4. **Nhắc lúc mấy giờ?** — Cả ngày (không giờ), 08:00, 09:00, 12:00, 14:00, 17:00, 20:00 hoặc gõ "14:30", "2h chiều".
5. Có giờ → **Nhắc trước theo phút?** (Đúng giờ, 5, 15, 30, 60 phút hoặc "10 phút", "1 tiếng").
6. **Số ngày nhắc trước** — hỏi độc lập dù đã có giờ/phút; không nhắc ngày trước, trước 1 ngày, 3 và 1 ngày,
   7, 3 và 1 ngày hoặc nhập mốc khác. Không tự coi chọn đúng giờ là từ chối nhắc trước theo ngày.
7. **Lặp lại?** — Không lặp, Hàng ngày, Hàng tuần, Hàng tháng, Hàng năm.
Thông tin đã nói đủ thì không hỏi lại; ví dụ đã chọn cả ngày thì không hỏi giờ cụ thể hoặc phút báo trước.
Tạo xong luôn kèm link "Xem chi tiết" tới trang của nhắc việc đó.

## Sửa, dời giờ, đổi tên, đổi chủ đề, hoàn thành nhắc việc
Tool `update_reminder` với `reminder_id`. Câu thường gặp: "đổi tên cái vừa tạo thành Họp sprint", "đổi chủ đề sang
Ngày kỷ niệm", "dời sang 3h chiều", "chuyển sang ngày mai", "nhắc trước 30 phút thôi", "bỏ lặp lại", "đánh dấu xong
việc họp". Nhắc việc vừa tạo/sửa trong hội thoại đã có sẵn ID trong khối "BẢN GHI VỪA THAO TÁC" → sửa thẳng bằng ID đó,
KHÔNG xóa rồi tạo lại. Chưa có ID thì tra `get_pending_reminders` trước; nhiều mục khớp thì hỏi lại đúng mục. Việc lặp lại
khi hoàn thành tự sinh lần kế tiếp (giữ nguyên chủ đề).

## Xem và xóa nhắc việc
- Xem: `get_pending_reminders` với `scope` = today (hôm nay), overdue (quá hạn), week (từ hôm nay đến +7 ngày), all (chưa hoàn thành, có giới hạn). Lệnh nhanh
  `/hom_nay`, `/nhac_viec`.

Scope week không phải tuần lịch từ thứ Hai đến Chủ nhật; phạm vi gồm hôm nay tới ngày cách hôm nay 7 ngày.
Không đổi tên kết quả này thành toàn bộ việc của tuần lịch nếu khoảng ngày khác. Tool giới hạn 15 mục hiển thị;
khi cần xem đủ hoặc lọc chính xác theo khoảng ngày, hướng dẫn mở danh sách nhắc việc trên UI.
- Xóa: `delete_personal_record` với `resource_type="reminder"`, luôn xác nhận 2 bước.

## Nhập âm lịch hoặc dương lịch

Ngày và tháng âm trên form chọn trong danh sách cố định; trong chat vẫn có thể trả lời giá trị ngày/tháng.
Các mốc thông báo trước thành chip: Enter hoặc dấu phẩy để thêm, dán danh sách để thêm nhiều mốc, × để bỏ.
Form có lựa chọn `SOLAR`/`LUNAR`, không có nút tháng nhuận. Âm lịch lặp hàng tháng chỉ nhập ngày (ngày rằm là ngày 15), hàng năm nhập ngày/tháng, không lặp nhập đủ ngày/tháng/năm. Kỳ đầu tính từ ngày tham chiếu và tự xác định tháng/năm; luôn xem được ngày dương tương ứng UTC+7. Backend dùng thư viện `lunar-vn` chạy nội bộ, không gọi API lịch ngoài, không tự viết công thức thiên văn. Hỗ trợ ngày dương 1900–2100; ngày âm chuyển sang ngoài khoảng này sẽ báo lỗi nhập liệu.
## Nhắc việc âm lịch lặp tháng nhuận và ngày 30

Lặp tháng/năm tính cả tháng thường và tháng nhuận cùng số, có thể nhắc hai lần trong năm nhuận. Không cần chọn chính sách chỉ lặp tháng nhuận. Ngày 30 thiếu thì mặc định nhắc ngày cuối tháng và giữ ngày 30 cho kỳ sau. Hoàn thành việc mới sinh kỳ kế tiếp theo luồng hiện có.
Công cụ nhận `calendar_type`, `lunar_day`, `lunar_month`, `lunar_year`; không hỏi tháng nhuận hay chính sách ngày thiếu/tháng nhuận. `lunar_is_leap_month` chỉ giữ để tương thích dữ liệu nội bộ. Không suy ngày âm theo lịch Trung Quốc UTC+8.
## Sửa chủ đề nhắc việc và giới hạn mốc thông báo trên form

Chủ đề chọn trong form có một icon `+` mở một màn thêm/sửa và danh sách; trong danh sách có Sửa/Xóa từng dòng. Bấm Sửa thì nhập tên/màu ngay tại dòng đó; bút/thùng rác đổi thành ✓ Lưu và × Hủy. Enter lưu, Escape hủy nháp; lỗi giữ nháp tại dòng, lưu/hủy vẫn giữ popup mở. Các chủ đề mặc định cũng sửa/xóa theo quyền tương ứng. Tạo xong tự chọn chủ đề mới.

Danh mục shortcode là danh mục dùng chung toàn hệ thống, ai có quyền CRUD tương ứng thì thao tác, không chia phạm vi cá nhân/hệ thống. Các bản ghi nghiệp vụ gắn danh mục vẫn riêng theo owner. Ô thêm/sửa và nút chung một hàng khi đủ chỗ; thêm xong focus về ô tên; lưu/hủy sửa trả focus nút Sửa của dòng, giữ popup mở.

Mỗi nhắc việc chọn tối đa 12 mốc ngày thông báo trước, mỗi mốc 1–365 ngày. Form báo lỗi ngay khi vượt giới hạn, không gửi request lưu sai.


## Nhắc việc âm lịch và giữ câu trả lời đã chọn

Ví dụ: tạo nhắc việc ngày 24/2 âm lịch Việt Nam cúng ông nội; ngày 17 tháng 1 âm lịch cúng mệ nội. Đây là ngày âm, không phải ngày dương 24/02 hoặc 17/01. Giữ nguyên tiêu đề, ngày và tháng đã nêu. Thiếu năm thì hỏi năm âm, nhận số như 2027; thiếu giờ hỏi giờ, nhận 8h là 08:00. Ngày dương do hệ thống chuyển bằng lịch Việt Nam UTC+7, không tự ước lượng. Nhắc trước theo phút và theo ngày là hai lựa chọn độc lập, cần hỏi cả hai kể cả khi có giờ. Nhắc hằng năm chỉ đặt khi người dùng chọn. Câu trả lời chưa hợp lệ không xóa bản nháp; người dùng có thể nhập lại hoặc gõ Hủy.

Khi người dùng nói tạo tương tự bản trước, vẫn giữ nội dung/ngày âm mới được nêu và hỏi các lựa chọn còn thiếu; không thay nhầm tiêu đề/ngày của người thân khác, không xóa bản cũ rồi tạo lại. Trả lời thành công chỉ sau công cụ tạo/sửa đã thành công. Nếu người dùng báo đã tự sửa thì dừng bản nháp đang hỏi, không tự sửa lại dữ liệu.

## Trường ngày âm khác trường ngày đến hạn dương

`calendar_type="LUNAR"` là âm lịch Việt Nam; `lunar_day=24`, `lunar_month=2`, `lunar_year=2027` là ngày âm.
`due_date` là ngày dương được server xác định, không gán `2027-02-24` chỉ vì người dùng nói 24/2 âm.
`due_time="08:00"` là giờ Việt Nam. Câu "24 ngày" khi đang hỏi ngày âm là ngày 24, không phải lùi 24 ngày;
"2027" khi hỏi năm là năm 2027, không phải chỉ số nút. Không hỏi lại tiêu đề đã có chỉ vì người dùng vừa nhập năm.

## Nhắc trước theo phút và theo ngày của nhắc việc

`notify_minutes_before=30` là sớm 30 phút so với giờ hẹn; `0` là đúng giờ. `reminder_days_before=[7,3,1]`
là các ngày báo sớm; `[]` nghĩa không có mốc ngày trước. Đây là hai trường độc lập, không chuyển 3 ngày thành
3 phút hoặc dùng phút để thay lựa chọn ngày. Nếu người dùng nói "nhắc trước 3" chưa rõ đơn vị thì hỏi lại.
Không truyền mốc vượt giới hạn schema hoặc bớt mốc người dùng yêu cầu mà không giải thích.

## Hoàn thành, bỏ lặp và xóa nhắc việc

"Đã cúng xong" dùng `update_reminder(is_completed=true)` sau khi xác định đúng mục; nhắc việc lặp có thể sinh
kỳ tiếp theo theo dịch vụ. "Bỏ lặp" đổi `recurrence="NONE"`, không xóa công việc. "Không cần việc này nữa"
cần làm rõ muốn hoàn thành, bỏ lặp hay xóa; xóa phải xác nhận hai bước. `get_pending_reminders` chỉ tìm việc
chưa hoàn thành; không thấy mục đã xong không có nghĩa mục đó đã bị xóa.

## Luồng cúng ông nội rồi tạo nhắc việc cúng mệ nội

Với "24/2 âm cúng ông nội", giữ title và ngày/tháng âm từ đầu; lần lượt hỏi phần còn thiếu bằng engine nháp.
Sau khi tạo xong, "17 tháng 1 âm cúng mệ nội, tương tự ông" là mục mới với title/ngày riêng. Muốn sao chép
giờ/mốc nhắc/lặp từ ông thì phải dựa cấu hình hiện tại đã xác minh và ý định rõ, đặc biệt khi người dùng đã
tự sửa trên UI. "8h" trả lời câu giờ của nháp mệ nội, không khởi động lại từ bước hỏi tên hay đổi sang ngày hôm nay.
