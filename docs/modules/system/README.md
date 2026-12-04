# Module System (`system`)

Nền tảng hệ thống: tài khoản, vai trò và phân quyền, đăng nhập và phiên, thư viện file, thông báo, tiền tệ/tỷ giá,
lịch sử thay đổi, danh mục webhook/callback.

- BE: `backend/app/system/` · FE: `frontend/src/modules/system/`
- URL quản trị: `/quan-tri/he-thong/...` (en `/admin/system/...`)

## Model chính

| Nhóm | Model |
| --- | --- |
| Tài khoản | `User`, `UserSocialAccount`, `AuthSession`, `RefreshToken` |
| Phân quyền | `Role` (enum field `RoleAutoGrant` khai cạnh model), `Permission`, `RolePermission`, `UserRole` |
| Thư viện | `Attachment`, `AttachmentFolder` |
| Thông báo | `Notification`, `NotificationDelivery`, `NotificationPreference`, `PushDevice`, `TelegramChat`, `SystemAnnouncement` |
| Danh mục | `Currency`, `ExchangeRate`, `Setting` |
| Khác | `JournalEntry` (lịch sử thay đổi), `RateLimitBucket` |

## Quyền

Một class quyền mỗi tài nguyên ở `app/system/permissions/`, mỗi class một file FE cùng tên ở `permissions/`.

| Class | Tài nguyên | `MEMBER` (thành viên) |
| --- | --- | --- |
| `UserPermission` | `user` | không |
| `IamPermission` | `role`, `permission` | không |
| `SessionPermission` | `session` | không |
| `AttachmentPermission` | `attachment` (+ `manage_all`, `read_private`) | read, create, update, delete |
| `AttachmentFolderPermission` | `attachment_folder` | read, create, update, delete |
| `JournalEntryPermission` | `journal_entry` (read, delete) | không |
| `SettingPermission` | `setting` | không |
| `NotificationPermission` | `notification` | read |
| `NotificationPreferencePermission` | `notification_preference` | read, update |
| `PushDevicePermission` | `push_device` | read, create, delete |
| `TelegramChatPermission` | `telegram_chat` (+ `manage_all`) | read, create, update, delete |
| `NotificationDeliveryPermission` | `notification_delivery` (read, update = gửi lại, delete, + `manage_all`) | read |
| `AnnouncementPermission` | `announcement` | không |
| `CurrencyPermission` | `currency` | read |
| `ExchangeRatePermission` | `exchange_rate` | read |
| `WebhookPermission` / `CallbackPermission` | danh mục webhook/callback | không |

Cơ chế "của mình / của mọi người": [../../features/permission-scope.md](../../features/permission-scope.md).

## Màn quản trị (sidebar theo cụm)

| Cụm | Màn | Route |
| --- | --- | --- |
| Tài khoản & phân quyền | Người dùng · Phiên · Vai trò · Quyền | `nguoi-dung`, `phien`, `vai-tro`, `quyen` |
| Thư viện | Thư viện file | `thu-vien` |
| Thông báo | Nhật ký thông báo · Gửi thông báo | `nhat-ky-thong-bao`, `gui-thong-bao` |
| Danh mục | Tiền tệ · Tỷ giá | `tien-te`, `ty-gia` |
| Tích hợp | Webhook · Callback | `webhook`, `callback` |
| Vận hành | Cài đặt · Nhật ký thay đổi | `cai-dat`, `nhat-ky` |

Trang công khai/đăng nhập: đăng nhập (mọi tài khoản mặc định vào Client Portal `/portal`; Admin tự chuyển sang `/admin` qua `UserMenu`), quên/đặt lại mật khẩu, xác thực email, lời mời, callback OAuth, trang mở
file riêng tư `/tep/{id}`. Chuông thông báo chuẩn hóa link cũ `/admin/finance/...` và `/admin/sessions` về `/portal/...`.

Làm mới phiên phân biệt 401 thật với lỗi mạng/5xx; lỗi tạm giữ người dùng trên trang để thử lại, không xóa
cache và báo hết phiên. Trang mở tệp riêng tư kiểm quyền qua React Query/service/apiClient, có deadline,
không theo redirect hoặc giữ URL storage riêng tư trong dữ liệu client. Lệnh `seed_test_accounts` không in
mật khẩu, kể cả mật khẩu tùy chỉnh từ `--password`.

## Sự kiện thông báo

`system.auth.login`, `system.auth.new_device`, `system.auth.password_changed`, `system.announcement.published`,
`system.notification.delivery_failed`, `system.storage.quota_warning`, `system.database.quota_warning` (cron dọn dẹp
đo `pg_database_size`, cảnh báo từ 80% của `DATABASE_MAX_BYTES`) (hằng ở `constants/system_notification_event.py`).

## Webhook / Callback

- Callback: `system.google_oauth`, `system.github_oauth` (đăng nhập Google/GitHub), xem
  [../../guides/oauth.md](../../guides/oauth.md).
- Webhook `system.notification_dispatch` — `POST /api/v1/system/notifications/dispatch`: Upstash QStash gọi sau
  khi có thông báo (chữ ký `Upstash-Signature`, luôn gửi) và cron-job.org gọi mỗi 10 phút (`Bearer CRON_SECRET`;
  mốc `notification:next_due` trong Redis chưa tới thì trả `sent=0`, không chạm DB; khi rảnh đặt `IDLE_RECHECK_SECONDS = 24 giờ`). Xem
  [../../guides/notification-setup.md](../../guides/notification-setup.md).
- Cache Redis công khai (`SettingService`): `get_public_settings()` cache các cài đặt `is_public=True` trong `600 giây` (namespace `system:settings:public`), tự tăng version sau commit khi `set_setting_value()` cập nhật để giảm SQL khi mở trang đăng nhập/trang chủ.
- Cache Redis dung lượng R2 (`AttachmentService`): `get_current_storage_usage_bytes()` cache `300 giây` (`system:storage:r2_usage_bytes`), ngoại trừ kiểm tra trần dung lượng khi upload `create()` luôn truyền `use_cache=False` để lấy số đo tươi và tự vô hiệu hóa cache sau commit khi thay đổi/purge tệp.
- Polling FE (`useUnreadCount`): hỏi lại chuông ở tab foreground mỗi `15 phút` khi tắt Push / `30 phút` khi bật Push (`staleTime` `2 phút` / `5 phút`); `usePushRegistration` khử trùng đăng ký thiết bị trong `24 giờ` qua `localStorage` (`system_push_device_sync`).

## Gửi thông báo

- `notify` chỉ ghi `Notification` + `NotificationDelivery(PENDING)`; **request không gọi FCM/SMTP/Telegram**. Sau
  commit đá `NotificationKickService` một lần cho cả request (mốc Redis `notification:next_due` + tin QStash).
- Lỗi tạm → `next_attempt_at` theo lùi dần 1/5/15/60/240 phút và hẹn QStash gọi lại đúng lúc đó.
- Token bot Telegram chung đọc từ ENV (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, webhook `POST /api/v1/system/telegram/webhook` xác thực bằng header `X-Telegram-Bot-Api-Secret-Token` dẫn xuất từ `DJANGO_SECRET_KEY`); module khác có thể đăng ký callback nhận tin nhắn qua `ModuleRegistry.register_telegram_update_handler`. Khi Telegram trả 401/403/404 cho đích nhận `TelegramChat` → đánh dấu lỗi `TELEGRAM_CHAT_UNREACHABLE`, một bản `FAILED` + cảnh báo.
- `NotificationService.notify(..., kick=False)` hỗ trợ phát hàng loạt và dồn một lần gọi `NotificationService.flush_kick()`.
- Tin Telegram/email dựng bằng `NotificationMessageFormatter`: `<icon> <b>Tiêu đề</b>`, các dòng `details`, `🕒 Thời gian`,
  `👉 Xem chi tiết`. Icon sự kiện: đăng nhập 🔐, thiết bị mới 🛡️, đổi mật khẩu 🔑, thông báo hệ thống 📢, gửi lỗi 🚨,
  dung lượng R2 💾, dung lượng DB 🗄️ (finance: tiền vào 💰, cần xử lý 🧾, webhook sai 🚫).
- Token push hết hạn (`PUSH_TOKEN_INVALID`) chỉ tắt thiết bị, không sinh cảnh báo "gửi thất bại" (`SILENT_FAILURE_CODES`).
- Email theo mẫu (quên mật khẩu, xác minh, lời mời) gửi đồng bộ (`EMAIL_ASYNC=False`, `EMAIL_TIMEOUT=5`).
- Login ghi log `auth.login steps rate_limit=.. authenticate=.. session=.. notify=.. commit_kick=.. profile=..
  total=..` kèm `request_id`; dispatcher ghi `notification.send delivery=.. channel=.. status=.. elapsed=..`.
- Rate limit đếm bằng Redis khi có `REDIS_URL` (không ghi bảng `system_rate_limit_bucket`), lỗi thì về PostgreSQL.

## Ngôn ngữ (`Language`) & Bảng mapping đa ngôn ngữ

- Model `Language(JournalTracker, CoreModel)` lưu danh mục ngôn ngữ dùng chung toàn hệ thống (`code`, `name`, `native_name`, `flag_emoji`, `is_default`, `is_active`, `sort_order`), mặc định seed `vi` và `en` qua `LanguageSeedService`.
- Quyền `LanguagePermission`: `read`, `create`, `update`, `delete`, `manage_all`; `MEMBER` có quyền `read`.
- Endpoint: `/api/v1/system/languages` (CRUD + `bulk-update` + `bulk-delete` + `history`) và `GET /api/v1/system/languages/active` (`AllowAny`, cache Redis `system:languages`).
- Giao diện quản trị tại `/quan-tri/he-thong/ngon-ngu` (cụm Danh mục).

## Mẫu email (`EmailTemplate`)

- Model `EmailTemplate(JournalTracker, CoreModel)` lưu 1 bản ghi/mẫu kèm `translations` và bảng mapping quan hệ `EmailTemplateTranslation` (khóa ngoại tới `EmailTemplate` và `Language`), tự động đồng bộ qua `EmailTemplateService`.
- Quyền `EmailTemplatePermission`: `read`, `create`, `update`, `delete`, `manage_all`; `MEMBER` gồm `(read, create, update, delete)`.
- Endpoint: `/api/v1/system/email-templates` (CRUD + `POST /{id}/duplicate` nhân bản mẫu hệ thống/cá nhân thành bản `PERSONAL` + `POST /{id}/preview` trộn biến mẫu + `bulk-delete`).
- `EmailTemplateSeedService` tự động nạp 4 mẫu mặc định (`feedback_thank_you`, `email_verification`, `password_reset`, `invitation`) qua `post_migrate`. `EmailService.send_template` ưu tiên đọc bản `SYSTEM` đang `ACTIVE` trong DB, dự phòng về file tĩnh `templates/system/email/`.
- Giao diện quản trị `/quan-tri/he-thong/mau-email` và Client Portal `/ca-nhan/mau-email` tích hợp `TiptapEditor` kèm trường trộn `{{...}}`.
- Portal gửi `portal_only=true` khi đọc danh sách và chi tiết qua ID; chỉ nhận nhóm `FEEDBACK_THANKS`/`CUSTOM`, gồm mẫu `PERSONAL` của mình và mẫu `SYSTEM ACTIVE` được phép. Mẫu `AUTH`/`NOTIFICATION` và mẫu cá nhân người khác trả 404 trong ngữ cảnh này, kể cả Admin. Cache chi tiết Portal tách khỏi cache Admin; API quản trị giữ phạm vi IAM thông thường.
- Form tạo/sửa dùng `FormLayout` và hai `FormSection` (Thông tin chung, Nội dung email); `FormActions` đưa nút Tạo/Lưu và Xem trước lên header dính của `FormPage`. Tab ngôn ngữ đồng bộ `?language=...`, độc lập với `?tab=history` của trang chi tiết; đổi tab giữ nháp từng ngôn ngữ, F5 giữ ngôn ngữ được chọn.

## Chức năng liên quan

- [File công khai và riêng tư](../../features/attachment-visibility.md)
- [Web Push](../../features/web-push.md), [cài đặt thông báo](../../guides/notification-setup.md)
- [Ẩn/khóa theo quyền](../../features/permission-ui.md), [cột Thao tác](../../features/table-actions.md)
- [Xác thực](../../architecture/authentication.md), [phân quyền](../../architecture/authorization.md)

## Avatar nút góp ý công khai (29/11/2026)

Cấu hình `public_feedback_config` trong Hệ thống → Cấu hình có bộ chọn ảnh riêng cho FAB góp ý, tách avatar Trợ lý AI. Setting lưu avatar_id và launcher_size (sm/md/lg) nội bộ; chỉ nhận ảnh công khai người sửa có quyền dùng, cấu hình luôn không công khai. API cấu hình công khai chỉ xuất URL đã kiểm tra dưới key `public_feedback_avatar_url` và cỡ nút `public_feedback_launcher_size` (mặc định md), không xuất ID cấu hình. Chọn cỡ nút trong cùng form chọn ảnh; đổi cỡ giữ ảnh và ngược lại. Ảnh xóa/riêng tư dùng biểu tượng dự phòng. Launcher giữ DOM/tooltip trigger ổn định khi kéo; hỗ trợ click bàn phím, cancel pointer và giữ vị trí trong viewport.

### Telegram qua outbox và avatar công khai

Đăng ký lưu `registration_kind`, mã và hạn để khôi phục hướng dẫn sau F5. Xác nhận/kết nối thử phát `system.telegram_chat.linked` và `system.telegram_chat.test_requested` qua `NotificationService.notify` với đích nội bộ đúng một chat; không gửi trực tiếp trong request/webhook. Hai sự kiện này không lệ thuộc tùy chọn kênh; chỉ ACTIVE/UNREACHABLE, đang bật, đúng owner được gửi. Dispatcher kiểm lại trước gửi và dùng retry/outbox sẵn có.

POST `/system/telegram-chats/{id}/test` nhận `idempotency_key` UUID tùy chọn, giữ các trường chat và thêm `delivery_id`, `delivery_status`. GET `.../{id}/test-status?delivery_id=...` yêu cầu quyền CREATE hoặc UPDATE, giới hạn đúng chat/owner/event; UI đọc tối đa 5 lần. Không xem trạng thái queued là đã gửi. Mã chờ xuất hiện trong API chỉ trong phạm vi quyền chat, bị xóa khi xác minh.

Avatar FAB lưu bằng attachment UUID trong `public_feedback_config` nội bộ; API công khai chỉ trả URL ảnh công khai qua `settings.public_feedback_avatar_url`. Xóa/chuyển ảnh sang riêng tư làm mất cache cấu hình sau commit.

### Cài đặt nội bộ và liên kết Telegram (30/11/2026)

- Cài đặt dùng một màn duy nhất: khối vận hành bot và bảng tham số có tìm kiếm/lọc nhóm, chỉ Xem/Sửa. Không chia tab/lặp các cờ đăng nhập ở thẻ riêng; link tab cũ được chuẩn hóa, giữ query Hồ sơ và bộ lọc. DELETE bị từ chối, bulk-delete không có route.
- Telegram cá nhân là một card trong cùng danh sách với Google/GitHub tại Hồ sơ → Tài khoản liên kết (popup và trang); nhóm nhận tin ở Thông báo. Một tài khoản chỉ có một định danh riêng đã xác minh, một Telegram ID không được liên kết nhiều tài khoản. Migration 0019 giữ bản ghi mơ hồ nhưng yêu cầu xác minh lại.
- Danh sách Hồ sơ gọi `GET /system/telegram-chats?mine=true`, chỉ trả liên kết của chính tài khoản kể cả Admin; không truyền bộ lọc này vẫn giữ phạm vi `manage_all` cho vận hành. API tùy chọn thông báo chỉ nhận nơi nhận của chính người lưu.
- Quyền bot nhóm lấy qua getMe/getChatMember/getChat: cần quyền gửi; chế độ mọi tin còn cần quyền đọc mọi tin (admin hoặc tắt Privacy Mode). Không bắt buộc admin chỉ để gửi/sửa tin của bot. Nút Kiểm quyền bot cập nhật lại trạng thái.
- Tùy chọn thông báo chia theo cụm chức năng mở/đóng độc lập, không phân trang/tìm kiếm/bộ lọc. Hiển thị đầy đủ sự kiện được API cấp quyền, gồm kỹ thuật có nhãn riêng; giữ nháp khi đóng cụm và lưu toàn bộ lựa chọn. Mỗi dòng có nhãn kênh bấm được, mobile xuống hàng không cuộn bảng ngang. Kênh trình duyệt có trạng thái bật/chặn, nhóm Telegram có nút Thêm nhóm ở tiêu đề và xác nhận trước khi gỡ.

### Bản vá bảo mật 01/12/2026

Origin cho OAuth và liên kết xác thực phải khớp allowlist URL tường minh, không suy quyền sở hữu từ regex preview. HTML mẫu email được dựng lại bằng `EmailHtmlSanitizer`: chỉ giữ thẻ/thuộc tính/CSS trình bày được phép, kiểm URL sau giải entity, bỏ sự kiện và phần tử nhúng; preview vẫn giữ iframe sandbox. Parser riêng cho mỗi lượt để không trộn email chạy song song.

### Chuẩn hóa khi cập nhật tài khoản

Email được chuẩn hóa trước khi so sánh với bản ghi hiện tại: gửi lại cùng email ở dạng chữ hoa không gây xung đột, còn email thuộc tài khoản khác vẫn trả ACCOUNT_EMAIL_EXISTS. Tài khoản tạo bằng lời mời được repository lưu ngay với mật khẩu không dùng được; không có bước ghi mật khẩu trực tiếp từ service. CurrencyService.find_by_code tra tiền tệ chưa xóa kể cả đang tắt cho luồng quản trị/seed; form chọn tiền tệ tiếp tục dùng get_active/get_active_by_code.

Token đặt lại mật khẩu và lời mời được kiểm lại trên user đã khóa trong transaction hoàn tất. Hai request dùng cùng token chỉ có một thành công; request sau bị từ chối sau khi đọc trạng thái/mật khẩu đã đổi. Endpoint chỉ kiểm token không lấy khóa. Xác minh email cũng khóa user trước so địa chỉ và ghi kết quả; vẫn giữ phản hồi idempotent khi email đã xác minh.

### Dò quyền mở tệp

GET `/system/attachments/{id}/content?check_access=true` kiểm cùng quyền với mở nội dung nhưng trả 204 không body, không truy cập storage hoặc sinh URL ký. Hai cờ boolean `stream`/`check_access` được kiểm bằng serializer. Trang chia sẻ dùng chế độ này trước khi điều hướng tải nội dung; lỗi mạng/máy chủ có nút thử lại, 403/404 cùng che quyền/tồn tại; đăng nhập giữ nguyên query quay lại.

### Tính nhất quán vai trò và cache hồ sơ

Mã quyền và vai trò của người dùng bỏ mọi liên kết đã xóa mềm. Bộ đếm vai trò bỏ user/quyền đã xóa và liên kết đã xóa; quyền ngừng hoạt động còn gán vẫn thuộc bộ đếm nhưng không xuất trong chi tiết đang dùng. Chi tiết vai trò và quyền được prefetch trong hai truy vấn.

Cập nhật hồ sơ kiểm chủ cache trước và sau request; kết quả thuộc phiên/tài khoản cũ bị bỏ, không ghi đè auth/me hoặc phát toast thành công cho tài khoản mới. Lỗi API được dịch theo locale bằng mã lỗi chung; nháp form giữ nguyên khi lưu thất bại. Bố cục hồ sơ co trong một cột trên mobile, thời gian tương đối được xuống dòng.

Trang và dialog dùng chung thẻ OAuth cùng hook module cho tải/gỡ liên kết, lấy URL OAuth và gửi thư xác minh. Danh sách lỗi hiện thông báo đã dịch cùng nút thử lại; không hiện Chưa cấu hình khi request thất bại. Gửi xác minh thành công mới bắt đầu cooldown 60 giây. Trang đồng bộ `?tab=...`; link `profileTab` cũ vẫn đọc được, khi chọn tab sẽ chuẩn hóa. Dialog giữ `profileTab` riêng để không đổi tab của trang nền.

### Chủ thiết bị push và cập nhật đồng thời

API thiết bị trong Hồ sơ chỉ đọc/gỡ dữ liệu của tài khoản hiện tại; response không trả token. Đăng ký có khóa/unique theo token, hai lượt tạo đồng thời đều nhận cùng thiết bị. Đổi chủ giữ người tạo, ghi người sửa; token legacy đã xóa mềm được phục hồi tường minh. Gỡ có điều kiện token + user_id tại DELETE, HTTP 204 kể cả không tồn tại/khác chủ; thiếu quyền vẫn 403 và ẩn danh 401.

Frontend gộp lấy token SDK, gộp API/refetch cùng owner/token/nhãn và tuần tự request giữa chủ trong cùng tab. Mốc 24 giờ có ownerId riêng, không chứa token thô. Lỗi đăng ký/danh sách có thao tác thử lại; cleanup đăng xuất luôn cố hủy subscription local dù đọc token/gỡ API lỗi, không tạo app/token/worker mới sau F5.

Tên và mô tả sự kiện trong tùy chọn thông báo được dịch ở Client theo `<module>.notificationEvents.<resource>.<action>`, gồm nhãn truy cập checkbox. Registry giữ metadata gốc; mã chưa có bản dịch dùng nhãn server. Test parity đối chiếu mọi sự kiện registry với vi/en của từng module, không cần đổi API.

Dispatcher chỉ vô hiệu hóa thiết bị với mã token hỏng rõ ràng của FCM, giữ thiết bị hoạt động khi lỗi payload/quyền cấu hình của lần gửi. Response thành công thiếu message ID hoặc JSON sai kiểu được phân loại retry thay vì ghi SENT. Nhãn NotificationDelivery chỉ dùng kênh/UUID, không chứa email đích. Gốc route System và các suffix/template có một nguồn, toàn bộ 35 route và pathname vi/en giữ nguyên.

Quản lý thư mục trong thư viện giữ nút Sửa/Xóa khi thiếu quyền, khóa kèm tooltip. Khóa thao tác bao trọn validate/lưu/xóa; request lỗi giữ nháp hoặc hộp xác nhận để thử lại. Xóa tệp trong thư viện cũng bỏ lần xác nhận trùng trước khi mutation cập nhật giao diện.

Thư viện tệp giữ sự kiện checkbox/nút Xem độc lập thẻ cha: Space chọn/bỏ chọn không mở panel; nhấp đúp nút Xem không gọi thêm Sửa. Nút con bị khóa khi thư viện đang bận. Nút Xem/Sửa và đổi chế độ có vùng bấm 40px; nút Xem hiện trên mobile và khi nhận focus, toolbar xuống dòng khi thiếu chỗ.

Bộ lọc thư mục chỉ lấy danh sách cache khi quyền đọc thư mục hiện tại còn hiệu lực. Tắt query không tự xóa cache React Query; khi mất quyền chỉ giữ tùy chọn Chưa phân loại và không hiển thị tên thư mục cũ.

Dialog chuyển thư mục khóa lô gửi tới khi request và callback hoàn tất, giữ đích để thử lại khi API từ chối. Cây cache chỉ hiển thị khi còn quyền đọc; đích phải còn trong các thư mục cùng chủ sở hữu. Đích đã mất quyền/không còn hợp lệ và lô rỗng không được gửi; nhiều chủ chỉ có thể bỏ phân loại. Tùy chọn Chưa phân loại dùng hằng UNFILED_FOLDER chung.
