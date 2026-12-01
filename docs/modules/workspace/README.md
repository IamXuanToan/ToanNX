# Module Workspace (`workspace`)

`WorkspaceOption` bổ sung nhóm `PAGE_BADGE` cho nhãn gợi ý ở trang sản phẩm: 7 mẫu DB qua migration
`0022_page_badge_catalog`, dùng quyền CRUD danh mục hiện có, chia sẻ cho mọi người dùng có quyền.
API create/update giới hạn riêng tên nhóm này tối đa 40 ký tự; semantic code để trống. Seed có ID ổn định
và không hồi sinh mẫu đã sửa/xóa. Nhãn trên sản phẩm lưu bản chụp chữ/màu, không có FK tới danh mục,
nên xóa mẫu không sửa nội dung trang của người khác. Metadata enum của tool/schema lấy từ model;
hướng dẫn biên tập nằm trong tri thức `client_portal/trang-ca-nhan-duong-dan-giua.md`.

Trợ lý cá nhân toàn diện trong Client Portal (`/ca-nhan` · `/en/portal`) và Quản trị Chatbot AI & Lịch bản tin dùng chung trong Admin (`/quan-tri/he-thong/tro-ly-ai`): theo dõi Thiết bị & Bảo hành/Sửa chữa, Dịch vụ định kỳ & Lịch sử thanh toán gia hạn, Két sắt bí mật mã hóa AES-256, Nhắc việc cá nhân (kèm mốc ngày nhắc trước), Lịch tổng hợp 6 nguồn (kèm Tiền vào & Donate), Bản tin Digest tự động (mọi kênh thông báo Website/Telegram/Email cấu hình tập trung tại **Hồ sơ → Thông báo**) và Chatbot AI 1 luồng Web + Telegram (OpenAI-compatible `xKiro`).

- BE: `backend/app/workspace/` · FE: `frontend/src/modules/workspace/`
- URL Portal: `/ca-nhan/...`, `/en/portal/...`
- URL Admin: `/quan-tri/he-thong/tro-ly-ai`, `/en/admin/system/assistant` (gắn chung trong menu Hệ thống → Vận hành, dùng chuẩn `FormPage`/`FormLayout` như các danh mục Hệ thống)
- Phụ thuộc: `system`, `finance`, `utilities`, `novel`.

## Model (9 models)

| Model                   | Mục đích & điểm chính                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Asset`                 | Thiết bị cá nhân: định danh (`brand`, `model_code`, `serial_number`, `imei`, `specs`), giá mua quy đổi VNĐ chặt chẽ theo `WorkspaceExchangeService` (ngoại tệ thiếu tỷ giá → `400 WORKSPACE_CURRENCY_RATE_REQUIRED`), hóa đơn/chứng từ **riêng tư** (`M2M Attachment`), tính `warranty_end_date` (kẹp cuối tháng `add_months_clamped`). Có `JournalTracker`.                 |
| `AssetWarrantyClaim`    | Phiếu bảo hành / sửa chữa gắn `Asset` (`WARRANTY`, `PAID_REPAIR`, `MAINTENANCE`), trạng thái, trung tâm bảo hành, ngày hẹn/nhận trả, chi phí quy đổi VNĐ, tệp biên nhận riêng tư (`M2M Attachment`). Có `JournalTracker`.                                                                                                                                                                                                                                 |
| `Subscription`          | Dịch vụ định kỳ (`WEEKLY`, `MONTHLY`, `QUARTERLY`, `SEMI_ANNUAL`, `YEARLY`, `CUSTOM_DAYS` + `anchor_day`), tiền tệ + tỷ giá quy đổi VNĐ, `renew_date`, `reminder_days_before`. Có `JournalTracker`.                                                                                                                                                                         |
| `SubscriptionPayment`   | Lịch sử thanh toán gia hạn nguyên tử sinh từ `POST /subscriptions/{id}/renew` (có `period_from`..`period_to`, lấy tỷ giá tại ngày `paid_on`, gắn biên lai riêng tư `receipt_attachment`). Có `JournalTracker`.                                                                                                                                                                                                                                               |
| `VaultItem`             | Két sắt bí mật: trường `secret_encrypted` mã hóa qua `SecretCipher` (purpose `"workspace.vault.secret"`), `secret_last4`, `tags`. API đọc (`list`/`retrieve`/AI tools) **không bao giờ** trả `secret`; giải mã tách riêng ở `POST /vault-items/{id}/reveal` (quyền `workspace.vault_item.reveal`, ghi audit `JournalTracker`). Có `JournalTracker`.                                                                                                          |
| `Reminder`              | Nhắc việc cá nhân (`due_date`, `due_time`, `notify_minutes_before`, `reminder_days_before` chọn nhiều ngày/mẫu nhắc trước, `priority`, `is_completed`, `recurrence`, `topic`). Hoàn thành nhắc việc lặp sẽ tự sinh nhắc việc kỳ kế tiếp. Có `JournalTracker`. |
| `ReminderTopic`         | Chủ đề phân loại nhắc việc (`code`, `name`, `color`, `sort_order`, `is_system`). Seed 7 chủ đề mặc định hệ thống (`owner=None`, `is_system=True`: Công việc, Ngày kỷ niệm, Ngày giỗ, Gia đình, Sinh nhật, Sức khỏe, Tài chính) dùng chung và cho phép người có quyền CRUD chủ đề dùng chung qua Dialog trực tiếp trên form Nhắc việc (không thêm menu sidebar). Có `JournalTracker`. |
| `AssistantConversation` | Luồng chat Trợ lý AI: Web dùng **đúng 1 luồng duy nhất** mỗi user (`channel="WEB"`), Telegram lưu theo `external_chat_id` (`TELEGRAM_DM`, `TELEGRAM_GROUP`). Lưu hành động chờ (`pending_action`, `pending_expires_at`: nháp tạo mới / xóa 2 bước, TTL 10 phút).                                                                                                                                                                                                                                                                                                 |
| `AssistantKnowledgeChunk` | Đoạn tri thức RAG chung (không theo user) mô tả chức năng Client Portal: `source`, `heading`, `content`, `content_hash`, `embedding` `halfvec(768)` (Gemini), `embedding_model`. Tự đồng bộ sau mỗi `migrate` (hook `post_migrate`, DB test không gọi Gemini), thêm lệnh/task `sync_assistant_knowledge`. Nguồn: file `.md`, metadata model của tool và registry tool chung `ASSISTANT_RECORD_RESOURCES`. |
| `AssistantMessage`      | Tin nhắn trong luồng chat (`USER`/`ASSISTANT`/`TOOL`/`SYSTEM`, lưu `sender_telegram_id`, `tool_calls`, `model_used`, `tokens_used`, `contains_private_data`, `metadata` chứa `quick_replies`/`cards`).                                                                                                                                                                                                                                                                                                |

> Cấu hình Chatbot AI & Lịch bản tin dùng chung toàn hệ thống (Avatar công khai `assistant_avatar_id`, Tên `assistant_name`, Kích thước nút tròn nổi `launcher_size` `sm`/`md`/`lg`, Policy `assistant_system_prompt`, Model ưu tiên, Giới hạn token ngày, Quy tắc Bot Telegram nhóm/DM, Khung giờ gửi bản tin `digest_time_slots`, Mục hiển thị `digest_sections`, Mốc bảo hành/gia hạn mặc định) lưu tập trung tại `system.Setting` (`SettingKey.WORKSPACE_ASSISTANT_CONFIG`), sử dụng múi giờ hệ thống `UTC+7` (`Asia/Ho_Chi_Minh`), được data migration `0004_seed_assistant_default_policy` khởi tạo sẵn Policy an toàn chuẩn (cấm khủng bố, quân sự, phân biệt vùng miền & bảo mật Két sắt), chỉ Admin cấu hình qua `/api/v1/workspace/assistant/config`.

## Quyền (10 nhóm quyền)

Mọi quyền tài nguyên cá nhân đều có `MEMBER` và `MANAGE_ALL`; `AssistantConfigPermission` **không** thuộc `MEMBER` (chỉ Admin):

| Class                          | Tài nguyên             | `MEMBER`                                 |
| ------------------------------ | ---------------------- | ---------------------------------------- |
| `AssetPermission`              | `asset`                | read, create, update, delete             |
| `AssetWarrantyClaimPermission` | `warranty_claim`       | read, create, update, delete             |
| `SubscriptionPermission`       | `subscription`         | read, create, update, delete             |
| `SubscriptionPaymentPermission`| `subscription_payment` | read, delete                             |
| `VaultItemPermission`          | `vault_item`           | read, create, update, delete, **reveal** |
| `ReminderPermission`           | `reminder`             | read, create, update, delete             |
| `ReminderTopicPermission`      | `reminder_topic`       | read, create, update, delete             |
| `AssistantPermission`          | `assistant`            | chat                                     |
| `AssistantConfigPermission`    | `assistant_config`     | _(Chỉ Admin: read, update)_              |
| `WorkspaceDashboardPermission` | `dashboard`            | read                                     |
| `WorkspaceCalendarPermission`  | `calendar`             | read                                     |

> Lưu ý: Mọi tool của Trợ lý AI khi truy cập dữ liệu cá nhân luôn ép `owner_id=actor.pk` ngay cả khi người dùng có `*.manage_all`, đồng thời loại trừ hoàn toàn `VaultItem`.

## Động cơ Cron Serverless & AI

- **Đường W4 (Cảnh báo & Digest DB)**: `POST /api/v1/workspace/cron/tick` kiểm tra mốc Redis `workspace:cron:alerts_next_due` (TTL Redis **24 giờ**, cleanup 03:00 UTC chạy `refresh_cron_schedules` (cùng `sync_assistant_knowledge` đồng bộ tri thức RAG, chỉ nhúng Gemini đoạn mới/đổi) để bảo đảm mỗi ngày luôn truy vấn DB kiểm tra và re-warm lại Redis/QStash kể cả khi Redis mất khóa). Khi đến hạn, QStash gọi `POST /api/v1/workspace/cron/dispatch-due` để quét Reminder, Bảo hành (`Asset`), Dịch vụ (`Subscription`) và Digest theo khung giờ địa phương, rồi gọi `NotificationService.notify(...)` tuân theo cấu hình kênh nhận từng sự kiện trong **Hồ sơ → Thông báo** (`NotificationPreference`).
- **Trợ lý AI 1 luồng & Slash Commands**: `GET/DELETE /api/v1/workspace/assistant/thread` (1 luồng Web duy nhất, tự lọc bỏ bản ghi `TOOL` và bước `tool_calls` nội bộ để không lộ JSON hay bong bóng rỗng), `GET /api/v1/workspace/assistant/bot-profile` (chỉ đọc Avatar/Tên/Kích thước nút tròn/Model cho nút tròn Portal), `POST /api/v1/workspace/assistant/chat` hỗ trợ 7 lệnh Slash 0-token chuẩn tiếng Việt (`/hom_nay`, `/sap_toi`, `/chi_tieu`, `/thiet_bi`, `/nhac_viec`, `/xoa_lich_su`, `/tro_giup` kèm alias tiếng Anh), bộ Agentic Tools toàn diện cho **chỉ Client Portal cá nhân** (Hồ sơ cá nhân, Liệt kê module, Thống kê toàn diện, Nhắc việc, Thu nhập & Dòng tiền `days`/khoảng ngày, Nền tảng tài chính, Thiết bị & Bảo hành, Dịch vụ định kỳ, Két sắt bí mật có kiểm quyền `vault_item.reveal` & ghi audit, Link rút gọn, Mã QR, Trang cá nhân; kiểm tra quyền RBAC thực tế, xác nhận 2 bước chống xóa nhầm qua `AssistantConfirmationService`, ép `owner_id=actor.pk`, tuyệt đối cấm truy cập Admin) và suy luận LLM đa model fallback qua `XKIRO_API_BASE` (`timeout <= 5s`/turn, deadline 20s, Redis model cooldown 120s khi lỗi 5xx/429). Chi tiết xem [Trợ lý AI & Chatbot Telegram hai chiều](../../features/assistant-ai.md).
- **Telegram hai chiều**: `WorkspaceConfig.ready()` đăng ký handler vào `ModuleRegistry` để nhận update từ webhook `system` (hỗ trợ `/xac_minh` / `/verify_owner` xác minh chính chủ qua DM và 7 lệnh tương tác), hỗ trợ 2 chế độ phản hồi từng nhóm trên `TelegramChat.group_reply_mode` (`mention_only` hoặc `all_messages` cho nhóm 2 người), kiểm tra chính sách AI & nhóm toàn cục từ `AssistantConfigService`, đẩy xử lý nền 1-hop qua QStash tới `POST /api/v1/workspace/assistant/telegram-process`.

## Sự kiện thông báo

Khai báo trong `app/workspace/module.py` (`scope="PERSONAL"`, `audience="OWNER"`):

- `workspace.reminder.due`
- `workspace.digest.daily`
- `workspace.warranty.expiring`
- `workspace.subscription.renewing`

## Frontend Routes (`/ca-nhan/...`, `/quan-tri/...`)

- **Nút tròn Chatbot AI kéo-thả toàn Portal (`AssistantFloatingWidget`)**: render vòng tròn Avatar/Bot kéo thả bằng Pointer Events và **tự hít sát cạnh gần nhất trong 4 cạnh màn hình** khi thả (lưu tọa độ tại `localStorage["assistant_launcher_position"]`), kích thước nút tròn (`sm` 40px / `md` 48px / `lg` 60px) đồng bộ từ cấu hình Admin `launcher_size`. Bấm để bật/tắt popup chat 1 luồng (cỡ cố định `420x560` tự co theo khung nhìn) dùng chuẩn `Message` / `MessageScroller`, tin nhắn Trợ lý hợp lệ được render Markdown qua `MarkdownContent` (tiêu đề, in đậm/nghiêng, danh sách, code block, bảng GFM, link an toàn qua `toSafeHttpUrl`), header gọn gồm `[🗑 Xóa lịch sử]` (hộp xác nhận) và `[×]`, chân khung giữ thanh lệnh nhanh + gợi ý `/` (gồm `/xoa_lich_su` / `/clear`) hiển thị badge trường trộn thân thiện, mọi tooltip dùng `AppTooltip`, ẩn nhãn model/token kỹ thuật, và hiện hiệu ứng `{Tên Bot} đang suy nghĩ` khi chờ AI. Người dùng Portal không có quyền sửa cấu hình Bot.
- `/ca-nhan/thiet-bi` (`.../tao-moi`, `.../[id]?tab=claims`) · deep-link `/ca-nhan/bao-hanh`
- `/ca-nhan/dich-vu` (`.../tao-moi`, `.../[id]?tab=payments`) · deep-link `/ca-nhan/gia-han`
- `/ca-nhan/ket-sat` (`.../tao-moi`, `.../[id]`)
- `/ca-nhan/nhac-viec` (`.../tao-moi`, `.../[id]`, dùng `DateTimePicker` gọn trong 1 khung cho Ngày & giờ đến hạn, `ChipListInput` có option mẫu chọn nhiều ngày nhắc trước, `TagsInput` có tooltip `!`)
- `/ca-nhan` (`PortalCalendar`): Lịch tổng hợp 6 nguồn (Dịch vụ định kỳ, Nhắc việc, Bảo hành thiết bị, Hẹn trả sửa chữa, **Tiền vào** và **Donate**), hiển thị trực tiếp các pill sự kiện/tiền vào/donate ngay trên từng ô ngày.
- `/quan-tri/he-thong/tro-ly-ai` (`en`: `/admin/system/assistant`): Trang quản trị Chatbot AI & Lịch bản tin chuẩn `FormPage` + `FormLayout` trong menu `Hệ thống` (cấu hình Avatar/Tên/Kích thước nút tròn/Policy/Model/Telegram Bot, khung giờ & mục Digest toàn hệ thống, mốc cảnh báo mặc định, danh sách lệnh, khối copy `@BotFather /setcommands` và nút Hủy/Quay lại). Bật/tắt nhận bản tin của từng người dùng nằm ở Hồ sơ → Thông báo (`workspace.digest.daily`).

## Nhắc việc âm lịch và danh mục tại ô chọn (29/11/2026)

- `Reminder` chọn SOLAR/LUNAR, không có nút tháng nhuận. Âm lịch lặp hàng tháng chỉ nhập ngày, hàng năm nhập ngày/tháng, không lặp nhập đủ ngày/tháng/năm. API `/workspace/calendar/convert-date` tìm kỳ đầu từ `due_date` tham chiếu (mặc định hôm nay UTC+7) khi thiếu tháng/năm theo kiểu lặp; trả ngày dương và ngày âm đầy đủ để lưu, không dùng lại giá trị tháng/năm đang ẩn trên form. `LunarCalendarService` dùng `lunar-vn` offline UTC+7, hỗ trợ ngày dương 1900–2100; cặp ngày mâu thuẫn vẫn bị từ chối.
- Lặp tháng/năm lấy cả tháng thường/nhuận cùng số, không bỏ mất kỳ nhuận. Ngày 30 mặc định nhắc ngày cuối tháng nếu thiếu; giữ ngày gốc cho kỳ sau. Chính sách thiếu ngày legacy `SKIP` vẫn được tôn trọng cho dữ liệu cũ; `lunar_leap_policy` giữ để tương thích nhưng không còn giới hạn kỳ lặp. Hoàn thành kỳ hiện tại mới sinh kỳ tiếp theo, giống luồng cũ.
- Mọi shortcode dùng chung một icon `+` → thêm/sửa ngay trên danh sách; Sửa/Xóa theo từng dòng, gồm cả Chủ đề nhắc việc. Chủ đề mặc định cũng Sửa/Xóa theo quyền CRUD; danh sách chọn lấy đủ qua `listAll`, không cắt ở 100 dòng. Đóng popup trả focus về nút cộng, không submit form cha.
- CRUD `workspace-options` và `subscription-providers`: dùng chung, quyền từng model, history/bulk đầy đủ. Kind và semantic_code bất biến; Asset giữ các enum nền để không đổi nghiệp vụ bảo hành/kênh mua. Chọn FK sai kind hoặc danh mục đã tắt bị từ chối.
- FK nullable tương thích field legacy: thay field cũ thì gỡ FK cũ; field cũ không đổi giữ FK; cả hai mâu thuẫn trả 400; gửi FK null giữ snapshot. Đổi tên danh mục không sửa hàng loạt snapshot.
- Xóa danh mục đang dùng trả 409. `POST /{resource}/{id}/replace` nhận `replacement_id`, kiểm quyền update/delete danh mục và update tài nguyên liên quan, thay thế qua service rồi xóa trong một transaction; tối đa 100 tham chiếu/lần. Có thể tắt danh mục nếu chưa muốn thay thế.
- Nhà cung cấp có URL quản lý mặc định (2048 ký tự), chỉ gợi ý khi URL dịch vụ trống; không ghi đè URL đã sửa riêng. Backfill theo lô chỉ tạo danh mục từ dữ liệu đang dùng, không seed danh mục mỗi lần đăng nhập.

### Danh mục trong bảng và lịch âm

Các bộ lọc category/status/warranty_type/purchase_channel nhận đồng thời enum legacy và UUID của danh mục tự tạo (OR). Asset thêm brand_ref; Subscription thêm provider_ref. Tên trên bảng ưu tiên reference hiện tại, không chỉ hiển thị mã nền OTHER. Dữ liệu cũ được backfill theo owner, chỉ từ giá trị thật đang dùng, theo lô và chạy lại không nhân đôi.

Ngày âm giữ ngày/tháng/năm/tháng nhuận gốc, ngày dương quy đổi UTC+7 phục vụ lịch/thông báo. Form cho nhập âm/dương, xem ngày dương ngay; chính sách ngày 30 và lặp từ tháng nhuận có ô lựa chọn, không dựa vào câu trả lời của LLM.

Danh mục shortcode dùng chung không phân scope; owner chỉ ghi nhận người tạo. Không cần manage_all để sửa mục do người khác tạo. Quyền READ/CREATE/UPDATE/DELETE được giữ ở API; tham chiếu danh mục không mở quyền xem/sửa nhắc việc, tài sản, dịch vụ hoặc két sắt của người khác.

Shortcut danh mục sửa trực tiếp trong dòng qua `InlineLookupManager.editingId`: form thay nội dung dòng, ✓ Lưu / × Hủy thay icon bút/thùng rác. Form đầy đủ vẫn được tái sử dụng; không lặp thanh nút footer khi sửa, giữ popup sau lưu/hủy và trả focus về nút Sửa. Xem [luồng Portal](../../features/portal-public-pages-and-reports.md).

Kiểm thử Nhắc việc: xem [báo cáo CRUD và thông báo](../../audit/reminder-crud-notifications-test.md). Form kiểm tối đa 12 mốc ngày nhắc trước (1–365), cùng giới hạn API; ô Chủ đề/Ưu tiên chia hai cột từ desktop để tablet không cắt nhãn.

### Form dịch vụ định kỳ

- `WorkspaceOption.Kind.PAYMENT_METHOD` là danh mục thanh toán dùng chung; `Subscription.payment_method_ref` bảo vệ tham chiếu, `payment_method` giữ snapshot và tương thích client cũ. Xóa/thay thế dùng cùng cơ chế với nhóm dịch vụ.
- Migration `0018` bổ sung nhóm dịch vụ còn thiếu và Tiền mặt/Chuyển khoản khi DB đã có tài khoản; không ghi đè tên hoặc trạng thái đã chỉnh sửa. Danh sách chọn chỉ lấy bản ghi DB; enum/snapshot cũ chỉ làm nhãn giữ chỗ, không thành lựa chọn ảo.
- Nhà cung cấp không còn lựa chọn rỗng “—”; URL quản lý trên form bị khóa nhập, lấy theo nhà cung cấp đang chọn và có nút Mở nhanh ở tab mới; sửa URL tại danh mục Nhà cung cấp.
- Ngày cố định trong tháng chỉ hiện cho chu kỳ theo tháng/quý/năm; để trống lấy ngày gia hạn tới. Tháng ngắn dùng ngày cuối tháng và vẫn giữ ngày gốc cho kỳ sau. PATCH `anchor_day: null` được chuẩn hóa trước khi ghi DB.
- `auto_renew` ghi nhận cài đặt tại nhà cung cấp, không tự thu tiền hoặc sinh thanh toán. `is_active` điều khiển nhắc hạn và chi phí dự kiến; tắt không xóa lịch sử.
- Mốc nhắc là chip Enter/dấu phẩy, giới hạn 0–365; phí cho phép 0 như API. Lỗi tham chiếu hiện tại ô danh mục tương ứng, không nằm ở field ID ẩn. Tải lại tiền tệ không xóa bản nháp.

### Telegram AI theo tài khoản người gửi (30/11/2026)

- Người gửi phải có liên kết private DM hợp lệ, tài khoản còn hoạt động và quyền workspace.assistant.chat. Nhóm chỉ xác định nơi phản hồi/chế độ mention; không dùng owner của phòng làm danh tính người gửi. Mọi tool tiếp tục kiểm RBAC và phạm vi cá nhân của tài khoản đã liên kết.
- Webhook gửi reply “Đang xử lý…” trước khi gọi AI/đẩy QStash, mang message_id vào worker và sửa chính tin đó thành kết quả/lỗi. Edit thất bại mới gửi tin dự phòng; câu trả lời dài có thể chia đoạn. Bàn phím nhóm gắn Telegram ID người hỏi, người khác không bấm thay được. Telegram chỉ cho sửa tin có inline keyboard; câu hỏi nhập tự do sau edit cần người dùng chủ động trả lời.
- Cài đặt workspace_ai_timeout_seconds mặc định 60 giây/model, giới hạn 1–60; fallback dùng tổng ngân sách 180 giây, frontend chờ 185 giây. ENV XKIRO_TIMEOUT_SECONDS là dự phòng; không bảo đảm vượt giới hạn runtime của nền tảng hosting.


### Thiết bị — danh mục lưu DB và form (30/11/2026)

`WorkspaceOptionSelect` không ghép enum/chuỗi legacy vào options. Mọi mục chọn/CRUD lấy từ DB (kể cả tham chiếu cũ có trong response thiết bị); snapshot chưa có FK chỉ hiện nhãn giữ chỗ. Migration `0020_seed_asset_catalogs` bổ sung 25 mã mẫu thuộc phân loại/trạng thái/kênh mua/loại bảo hành; không đổi tên/cờ có sẵn, không khôi phục mã từng bị xóa. Không seed hãng tùy ý.

Tạo thiết bị gắn ID DB cho các mặc định khi danh mục tải xong. Tải lại tiền tệ/danh mục không reset form đang nhập; ngày mua theo ngày local. Lỗi API `*_ref_id` được đổi camelCase rồi gắn vào ô người dùng thấy, không giấu ở field FK.

Form: Định danh + Mua hàng/Ghi chú ở cột chính; Bảo hành + Chứng từ riêng tư ở cột phụ. Mobile xếp lần lượt theo thứ tự này. Loại BH có trọn hàng để ô chọn và nút + không bị rớt; tiền/tỷ giá giữ chuỗi thập phân. Giữ nguyên quyền, API/enum nghiệp vụ và phạm vi dữ liệu cá nhân.

### Két sắt — danh mục DB và form (30/11/2026)

Migration `0021_seed_vault_catalog` bổ sung 6 phân loại mẫu vào DB, không khôi phục mục đã xóa hoặc ghi đè tùy chỉnh. Form tạo mặc định Tài khoản (`ACCOUNT`, khớp model), gắn ID của mục đang hoạt động sau khi tải danh mục; không thay lựa chọn của người dùng hoặc dữ liệu bản ghi cũ. Lỗi `category_ref_id` hiện tại ô Phân loại.

Form dùng `FormLayout`: Thông tin bí mật ở cột chính, Phân loại & Ghi chú ở cột phụ; mobile xếp một cột. Giữ common PasswordInput để che nội dung mặc định, dùng TagsInput nhận Enter/dấu phẩy và giới hạn bí mật 10000 ký tự theo API. Bỏ trống secret khi sửa không gửi trường này lên API; không đưa bản rõ vào response đọc thông thường. Ghi chú có hướng dẫn không nhập bí mật. Giữ RBAC, mã hóa và phạm vi owner hiện có.
### Hồi quy Telegram trước push (30/11/2026)

`TelegramAssistantReplyService` giữ sửa tin đang xử lý cho phản hồi thường/inline keyboard. Với `ForceReply`, gửi tin mới rồi dọn tin trạng thái sau thành công vì Bot API không hỗ trợ gắn ForceReply khi edit. Test fake Bot API mô phỏng cả gửi/sửa và dùng callback_data thật (kèm ID người gửi trong nhóm); test âm vẫn chặn người khác bấm lựa chọn. Test timeout fallback cấu hình rõ timeout nội bộ, không dựa ENV khi Setting đã có giá trị.
