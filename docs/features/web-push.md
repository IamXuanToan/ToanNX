# Thông báo đẩy trên trình duyệt (Web Push)

## Chức năng

Thông báo kênh `PUSH` hiện như Facebook:

| Tình huống | Hiển thị |
| --- | --- |
| Đang nhìn trang (tab toannx.com được **focus**) | **Thông báo của hệ điều hành** (Windows: thông báo nổi góc phải dưới, lưu ở Action Center) + chuông làm mới; không có toast trong trang (tránh báo hai lần) |
| Trình duyệt mở nhưng nằm sau cửa sổ khác / thu nhỏ / đang ở tab khác | **Popup của hệ điều hành** nổi ngoài trình duyệt (góc màn hình) + chuông các tab làm mới |
| Đã đóng hết tab (trình duyệt còn chạy) | Popup của hệ điều hành |

Bấm popup → focus tab toannx.com đang mở và điều hướng tới link thông báo; không còn tab thì mở tab mới.

## Luồng

1. Người dùng bật ở Hồ sơ → Thông báo (`PushDeviceCard`): `Notification.requestPermission()` (bắt buộc từ thao
   tác bấm) → `getPushToken()` đăng ký `/notification-sw.js` và lấy token FCM → `POST` push device.
2. Có sự kiện → `NotificationService.notify` chỉ ghi outbox (bản gửi kênh PUSH, `PENDING`) trong transaction →
   sau commit đá `NotificationKickService` → QStash gọi `POST /system/notifications/dispatch` ở lượt function riêng
   (vài giây sau; không có QStash thì đợi cron) → `FcmClient.send` gửi **tin data-only** (`title`, `body`, `link`,
   `level`, `notification_id`) kèm `Urgency: high`. Request gốc (ví dụ đăng nhập) không chờ FCM.
   Làm mới access token Google và gửi đều có timeout 3 giây; lỗi mạng là lỗi tạm, thử lại theo lùi dần.
3. `public/notification-sw.js` nhận `push`:
   - gửi `postMessage({ type: "notification", data })` tới mọi tab để làm mới chuông;
   - **luôn** gọi `showNotification`, kể cả khi đang xem trang: tiêu đề `ToanNX · <tiêu đề>` (dòng trên cùng của
     popup Windows luôn là tên trình duyệt, web không đổi được), icon `/brand/notification-icon.png` (logo trên nền
     trắng bo góc, rõ trên nền tối lẫn sáng), nút **Xem chi tiết**, `tag` = id thông báo, `renotify`; mức
     `WARNING`/`ERROR` dùng `requireInteraction` (popup ở lại tới khi tắt).
   - Thiết bị trong nội dung là nhãn ngắn do BE dựng (`system/utils/user_agent.py`: "Chrome trên Windows",
     "Cốc Cốc trên Windows"), không phải cả chuỗi User-Agent.
4. `useNotificationRealtime` ở trang: chỉ làm mới chuông, không hiện toast.

Không dùng SDK Firebase trong service worker (không `importScripts` từ CDN, không nới CSP).

## Điều kiện để thấy popup

- **Windows**: Chrome/Edge dùng thông báo của Windows (mặc định từ Windows 10). Kiểm Settings → System →
  Notifications: bật thông báo cho Chrome/Edge, tắt "Do not disturb"/Focus Assist. Nếu thông báo hiện trong khung
  riêng của Chrome thay vì góc Windows: `chrome://flags/#enable-system-notifications` phải là Enabled/Default.
- Sửa `notification-sw.js` xong, trình duyệt vẫn chạy bản cũ tới khi service worker được thay: DevTools →
  Application → Service workers → **Update** (hoặc **Unregister** rồi tải lại trang, bật lại thông báo).

- HTTPS (hoặc `localhost`), đã cấu hình biến `NEXT_PUBLIC_FIREBASE_*` (xem [../guides/notification-setup.md](../guides/notification-setup.md)).
- Quyền thông báo của site là "Cho phép". Đã chặn (`denied`) thì phải mở lại trong cài đặt site của trình duyệt;
  thẻ trong Hồ sơ hiện trạng thái này.
- Hệ điều hành cho phép trình duyệt hiện thông báo: Windows tắt Focus Assist / "Do not disturb", bật thông báo cho
  Chrome/Edge trong Settings → Notifications; macOS tắt Focus.

## Quy định

- Thông báo chỉ phát qua `NotificationService.notify` (rule backend §9); FE không tự gọi `new Notification()`.
- Payload là data-only; thêm field mới thì sửa cả `FcmClient`, service worker và `WorkerMessage`.
- `usePushRegistration` khử trùng đăng ký thiết bị khi mount trong **24 giờ** qua `localStorage` (`system_push_device_sync`, lưu digest FNV-1a thay cho token thô) để tránh gọi lặp `POST /push-devices` khi tải lại trang; thao tác bấm bật thủ công (`enable()`) luôn đồng bộ ngay với backend.

## File chính

- `frontend/public/notification-sw.js`
- `frontend/src/shares/lib/firebase-messaging.ts`
- `frontend/src/modules/system/components/notification/hooks/use-notification-realtime.ts`, `use-push-registration.ts`
- `backend/app/system/services/fcm_client.py`, `push_device_service.py`

## Đồng bộ chủ thiết bị và đăng xuất

Mốc 24 giờ có `ownerId` riêng và digest token/nhãn, không lưu token FCM thô. Đổi tài khoản, mốc cũ không có chủ hoặc mốc ở tương lai đều phải đồng bộ lại. Chuông và thẻ cài đặt cùng tải chỉ gộp một API và một lần làm mới danh sách; các lần đăng ký khác chủ được gửi tuần tự trong cùng tab. Công việc của phiên cũ bị bỏ trước/sau API, không ghi mốc của tài khoản mới. Mỗi tab trình duyệt có hàng đợi riêng; backend dùng upsert có khóa/unique theo token để hai lượt tạo cùng thành công trên một ID. Gỡ thiết bị lọc chủ ngay ở DELETE để không xóa thiết bị vừa chuyển chủ. Upsert tường minh khôi phục token legacy đã xóa mềm, giữ người tạo và cập nhật người sửa.

Bật/đồng bộ lỗi hiển thị thông báo có nút thử lại, không để Promise reject thoát từ thao tác bấm. Lỗi đọc danh sách có nút tải lại riêng. Quyền đăng ký được tải muộn hoặc đổi tài khoản thì trạng thái không giữ unsupported/lỗi của ngữ cảnh trước.

Đăng xuất cố gỡ thiết bị ở backend trước, rồi luôn cố hủy subscription trình duyệt kể cả bước đầu lỗi, quyền bị thu hồi hoặc cấu hình Firebase đã bỏ. Sau F5 chưa có instance SDK, cleanup dùng API service worker của trình duyệt và không tạo app/token/worker mới. Nếu instance SDK đã lấy token với worker của repo trong lượt chạy hiện tại, tiếp tục dọn token qua SDK. Mọi lỗi cleanup vẫn cho request thu hồi phiên chạy; không khẳng định xóa thành công khi cả trình duyệt/nhà cung cấp đều lỗi.

Quyền tạo thiết bị tách khỏi khả năng Notification/Push của trình duyệt. Tài khoản chỉ đọc vẫn thấy trạng thái trình duyệt thật và danh sách thiết bị; nút Bật bị khóa kèm tooltip thiếu quyền, không hỏi quyền hệ điều hành hoặc tự đăng ký. Tooltip dùng được bằng bàn phím.

Lấy token và cleanup giới hạn mỗi lần chờ ở 5 giây. SDK không nhận AbortSignal nên tác vụ nền có thể còn chờ nhà cung cấp; thử lại dùng cùng promise, không mở thêm request SDK. Hàng đợi giữ cleanup trước lượt lấy token mới và loại kết quả token thuộc vòng đời đã đăng xuất. Đăng xuất vẫn tiếp tục thu hồi phiên sau khi cleanup hết thời gian; toàn bộ luồng có thể gồm hai lần chờ 5 giây (đọc token rồi cleanup), ngoài request API nội bộ. Nếu SDK không bao giờ hoàn tất, đăng ký mới sẽ tiếp tục timeout thay vì vượt qua cleanup cũ.

Tùy chọn theo chức năng hiển thị tên/mô tả sự kiện bằng ngôn ngữ giao diện; nhãn checkbox dùng cùng bản dịch. Metadata mới cần đủ vi/en trong module và được test parity registry kiểm tra. Mã chưa được frontend biết vẫn hiển thị nhãn do server cung cấp.

FCM chỉ làm thiết bị ngừng hoạt động khi provider xác nhận UNREGISTERED hoặc SENDER_ID_MISMATCH. INVALID_ARGUMENT có thể do nội dung/giới hạn payload; lỗi cấu hình, 400/403 hoặc thiếu kênh chỉ làm lần gửi thất bại, không tắt thiết bị. HTTP 200 cần message ID chuỗi hợp lệ mới ghi SENT; phản hồi JSON hỏng được coi là lỗi tạm. Trước gửi, dispatcher kiểm lại thiết bị còn thuộc người nhận; thiết bị chuyển chủ không nhận thông báo chờ của chủ cũ.
