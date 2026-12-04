# Dịch vụ định kỳ (Subscription) — /ca-nhan/dich-vu, /ca-nhan/gia-han

## Bảng trường định danh và giá của dịch vụ định kỳ

| Tham số | Ý nghĩa |
| --- | --- |
| `name` | Tên gói/tên miền cần theo dõi, không phải tên tài khoản đăng nhập |
| `provider`, `provider_ref_id` | Tên nhà cung cấp hoặc tham chiếu danh mục đã lưu |
| `category`, `category_ref_id` | Nhóm dịch vụ hoặc ID danh mục tương ứng |
| `amount`, `currency_code` | Phí một chu kỳ và tiền tệ khi tạo; không tự nhân số kỳ |
| `manage_url` | Trang billing/quản lý dịch vụ; form có thể lấy từ nhà cung cấp |
| `notes` | Thông tin gợi nhớ, không lưu mật khẩu/token nhà cung cấp |
| `subscription_id` | ID cần sửa hoặc ghi gia hạn, không phải ID lần thanh toán |

## Bảng trường thời hạn và thông báo dịch vụ

| Trường | Ý nghĩa | Trường hợp phải hỏi rõ |
| --- | --- | --- |
| `billing_cycle` | Chu kỳ cước | Hàng tháng khác mỗi 30 ngày |
| `custom_cycle_days` | Số ngày cho CUSTOM_DAYS khi tạo | Không tự chọn 30 nếu chưa nói số ngày |
| `renew_date` | Hạn thanh toán tiếp theo | Khác ngày thanh toán gần nhất |
| `reminder_days_before` | Các mốc 0–365 ngày; [] tắt mốc | Thêm mốc cần giữ mốc cũ khi có ý định thêm |
| `auto_renew` | Ghi nhận tự gia hạn tại nhà cung cấp | Không thực hiện thanh toán/hủy thuê bao |
| `is_active` | Đang theo dõi/nhắc hạn | Tạm tắt không xóa lịch sử |

## Hội thoại mẫu tạo dịch vụ và các lựa chọn còn thiếu

"Thêm VPS 5 USD/tháng, hạn ngày 15/12" đã có tên, giá, tiền tệ, chu kỳ và hạn; chỉ hỏi mốc nhắc và auto_renew
nếu chưa nói. "Nhắc trước 7 và 1 ngày, tôi tự trả" giữ [7,1] và auto_renew=false. Không hỏi lại giá/chọn hàng
tháng chỉ vì người dùng vừa trả lời mốc ngày. Nếu thiếu tỷ giá hợp lệ, giải thích trường cần nhập trên form;
không thay USD bằng VND, không tự lưu phí 5 đồng để vượt lỗi quy đổi.

## Hội thoại mẫu đã thanh toán và chưa thanh toán

"Tôi vừa trả VPS 150k hôm qua" là ghi nhận đã trả: tìm đúng dịch vụ, gọi renew_subscription với paid_on và
amount đã xác định. "Nhắc tôi trả VPS hôm qua" có thể là yêu cầu nhắc việc, không phải xác nhận đã thanh toán.
"Đổi hạn VPS sang 20/12" chỉ cập nhật renew_date, không tạo lịch sử thanh toán. Khi ngôn ngữ chưa rõ đã trả
hay cần nhắc trả, hỏi một câu phân biệt trước khi gọi tool ghi gia hạn.

## Lịch sử thanh toán không phải hóa đơn của nhà cung cấp

SubscriptionPayment ghi kỳ được trả và tiền đã ghi nhận trong ứng dụng. Nó không tự phát hành hóa đơn,
không tải chứng từ từ website ngoài và không chứng minh nhà cung cấp đã nhận tiền. Chứng từ liên quan quản lý
trên UI theo khả năng form. Không dùng lệnh renew_subscription để sửa tiền của lần thanh toán cũ; tool ghi
lần mới có thể làm lệch hạn nếu dùng như thao tác sửa. Muốn xử lý lần ghi nhầm phải kiểm bản ghi cụ thể trước.

## Dịch vụ định kỳ là gì
Dịch vụ trả tiền theo chu kỳ (VPS, tên miền, SaaS, giải trí, viễn thông): tên, nhà cung cấp, nhóm, giá, tiền tệ, chu kỳ
gia hạn (Hàng tuần, Hàng tháng, Hàng quý, 6 tháng, Hàng năm, Tùy chỉnh theo ngày), ngày gia hạn tiếp theo, số ngày nhắc
trước, trạng thái tự gia hạn tại nhà cung cấp, trang quản trị dịch vụ (link tới trang của nhà cung cấp) và lịch sử thanh toán.

## Thêm dịch vụ định kỳ qua chat
Tool `create_subscription` với `name`, `amount` (VD "thêm Netflix 200k"). Hệ thống hỏi lần lượt: **Chu kỳ gia hạn**, (nếu
Tùy chỉnh) **Số ngày chu kỳ**, **Số ngày nhắc trước**, **Nhà cung cấp tự động gia hạn** (Có hoặc Không). Ngoại tệ cần tỷ giá; không
có tỷ giá tham chiếu thì hệ thống báo cần nhập tỷ giá.

## Giá dịch vụ, tiền tệ và ngày gia hạn

`amount` là phí một chu kỳ theo `currency_code`, không phải tổng đã thanh toán. `amount_vnd` do server quy đổi,
không nhân tỷ giá ước lượng. `renew_date` là hạn tiếp theo, không suy ngày đã trả tiền từ hạn này.
Nếu chưa rõ mốc gia hạn, hỏi để người dùng kiểm tra trước khi lưu. Form cho phép phí 0; riêng
`create_subscription` qua chat hiện yêu cầu số tiền lớn hơn 0, gói miễn phí nhập trên form.

## Chu kỳ gia hạn và ngày cố định trong tháng

`billing_cycle` gồm WEEKLY, MONTHLY, QUARTERLY, SEMI_ANNUAL, YEARLY, CUSTOM_DAYS theo schema hiện hành.
CUSTOM_DAYS cần `custom_cycle_days` từ 1–3650 khi tạo. Không đổi hàng quý thành 90 ngày vì tính theo tháng khác
tính theo ngày. `anchor_day` chỉnh trên form; tool sửa không nhận trường này hoặc `custom_cycle_days`.
Khi cần sửa chi tiết đó, mở dịch vụ thay vì gửi tham số ngoài schema.

## Gia hạn, xem và sửa dịch vụ
Câu thường gặp: "tôi vừa gia hạn Netflix", "đổi giá dịch vụ vừa thêm thành 260k", "tắt tự động trừ tiền", "nhắc trước 7 ngày cho VPS". Dịch vụ vừa tạo có sẵn ID → `update_subscription`. Xem lại tại `/ca-nhan/dich-vu/<id>`.
- Ghi nhận đã gia hạn, thanh toán: `renew_subscription` (tự lùi ngày gia hạn tiếp theo theo chu kỳ).
- Sắp gia hạn trong N ngày: `get_upcoming_subscriptions`; chi tiêu tháng: `get_spending_summary`.
- Sửa: `update_subscription`. Xóa: `delete_personal_record` với `resource_type="subscription"`, xác nhận 2 bước.

## Danh mục tại ô chọn
Nhà cung cấp, nhóm dịch vụ và phương thức thanh toán có một nút `+` quản lý ngay cạnh ô chọn. Phương thức thanh toán có mẫu Tiền mặt và Chuyển khoản. Trang quản lý dịch vụ trên form bị khóa nhập và lấy theo nhà cung cấp đang chọn. Sửa URL trong danh mục Nhà cung cấp; nút Mở nhanh mở URL ở tab mới. Bản ghi cũ chưa gắn danh mục vẫn hiển thị URL cũ để tương thích. Danh mục dùng chung theo quyền CRUD. Tắt sử dụng không làm mất nhãn trên dịch vụ cũ. Đang được dùng thì cần thay thế hoặc tắt trước khi xóa.
Tool chung hỗ trợ `subscription_provider` và `workspace_option` để xem/sửa tên, trạng thái; tạo danh mục mới trên giao diện.

## Quản lý danh mục dịch vụ trong form

Danh mục có shortcut chung chỉ một icon `+` cạnh ô chọn. Bấm mở một màn danh sách có thêm/sửa trực tiếp; trong danh sách có Sửa/Xóa từng dòng theo quyền. Tạo xong chọn mục mới, sửa/xóa mục khác không thay mục đang chọn của form cha.

Danh mục shortcode là danh mục dùng chung toàn hệ thống, ai có quyền CRUD tương ứng thì thao tác, không chia phạm vi cá nhân/hệ thống. Các bản ghi nghiệp vụ gắn danh mục vẫn riêng theo owner. Ô thêm/sửa và nút chung một hàng khi đủ chỗ; lưu xong giữ popup và focus về ô tên.

## Ngày cố định, chip nhắc trước và trạng thái dịch vụ trên form

Ngày gia hạn cố định trong tháng (1–31) chỉ dùng cho chu kỳ theo tháng/quý/năm. Để trống lấy ngày gia hạn tới; ngày 31 gặp tháng ngắn dùng ngày cuối tháng và vẫn giữ ngày 31 cho kỳ sau. Nhắc trước hạn dùng Enter hoặc dấu phẩy để thêm mốc 0–365 ngày; 0 là đúng ngày hạn, bỏ hết để tắt nhắc. Phí định kỳ được phép bằng 0.

`auto_renew` chỉ ghi nhận cài đặt tại nhà cung cấp; ứng dụng không tự trừ tiền hay xác nhận thanh toán. `is_active` bật/tắt nhắc gia hạn và đưa dịch vụ vào chi phí dự kiến; tắt vẫn giữ bản ghi và lịch sử thanh toán.

## Gia hạn dịch vụ là ghi nhận một lần thanh toán

"Tôi đã trả Netflix hôm nay" → tìm đúng dịch vụ rồi `renew_subscription(subscription_id=..., paid_on=...)`;
`amount` chỉ truyền nếu người dùng nêu số tiền khác. Tool ghi lần thanh toán và cập nhật hạn theo chu kỳ,
không chuyển tiền tới nhà cung cấp. Cần ID chính xác trước khi gọi; không gọi lại cùng lần trả tiền chỉ để
xem hạn mới. Nếu nghi trùng hoặc timeout, xem lịch sử thanh toán trước khi thử gia hạn lại.

## Dừng nhắc gia hạn khác với tắt tự gia hạn

"Tạm ngưng theo dõi VPS" dùng `update_subscription(is_active=false)` khi đã rõ dịch vụ.
"Không tự gia hạn" đổi `auto_renew=false` chỉ ghi nhận trạng thái, không hủy thuê bao hoặc tắt trừ tiền tại
nhà cung cấp. "Đừng nhắc trước" đổi `reminder_days_before` theo lựa chọn, không tự tắt cả dịch vụ.
Phân biệt ba ý định này và hỏi lại nếu câu nói chưa rõ.

## Tìm dịch vụ và lịch sử thanh toán đúng phạm vi

`get_upcoming_subscriptions` xem cửa sổ 1–90 ngày (mặc định 14), không liệt kê mọi hạn. Không thấy Netflix trong
cửa sổ này chưa chứng minh chưa tạo Netflix. Lịch sử dùng `list_my_records(resource="subscription_payment",
query="Netflix")`; số mục trả về có giới hạn, không kết luận tổng số lần trả suốt thời gian sử dụng.
Lọc đầy đủ trên trang Dịch vụ/Gia hạn khi tool chưa cung cấp đủ dữ liệu.

## Nhà cung cấp, URL quản trị và danh mục qua chatbot

`subscription_provider` sửa được `name`, `is_active`, `sort_order`, `default_manage_url` qua tool chung;
`workspace_option` chỉ sửa `name`, `is_active`, `sort_order`. Chúng không phải bản ghi Subscription.
Chat vẫn giới hạn danh mục theo chủ sở hữu trong registry; danh mục dùng chung ngoài phạm vi đó quản lý trên UI
theo quyền. Không tự tạo ID nhà cung cấp hoặc đổi cả danh mục chỉ để sửa tên riêng một dịch vụ.
