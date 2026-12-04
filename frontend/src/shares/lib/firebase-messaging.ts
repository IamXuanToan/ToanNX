import { env } from "@/shares/config/env";
import type { Messaging } from "firebase/messaging";
import { createCancelledError, waitWithTimeout } from "@/shares/lib/api/safe-fetch";

// Chỉ dùng deleteToken khi getToken đã gắn service worker của repo vào instance này.
// Instance mới sau F5 khiến SDK tự đăng ký /firebase-messaging-sw.js khi gọi deleteToken.
let activeMessaging: Messaging | null = null;
/** Lượt lấy token gắn với một vòng đời đăng ký, giữ promise nền cả khi caller timeout. */
type TokenOperation = { generation: number; promise: Promise<string> };
let pushTokenInFlight: TokenOperation | null = null;
let tokenGeneration = 0;
let messagingQueue: Promise<void> = Promise.resolve();

/**
 * Tuần tự SDK và cleanup để tác vụ cũ hoàn tất dọn trước khi tài khoản mới lấy token.
 *
 * @param operation - Tác vụ SDK/cleanup không có cơ chế hủy công khai.
 * @returns Promise gốc của tác vụ; hàng đợi vẫn chạy tiếp sau khi tác vụ lỗi.
 * @throws Error Khi tác vụ gốc thất bại; không làm kẹt tác vụ tiếp theo.
 */
function enqueueMessaging<T>(operation: () => Promise<T>): Promise<T> {
  const pending = messagingQueue.then(operation);
  messagingQueue = pending.then(
    () => undefined,
    () => undefined,
  );
  return pending;
}

/** Đường dẫn service worker tự viết (xử lý `push`, không cần SDK Firebase trong SW). */
export const NOTIFICATION_SW_PATH = "/notification-sw.js";
/** Kênh đồng bộ đã đọc giữa các tab. */
export const NOTIFICATION_CHANNEL_NAME = "notifications";

/**
 * Kiểm cấu hình công khai và API trình duyệt trước khi tải SDK push.
 *
 * @returns True khi đã cấu hình Firebase và có Notification, Service Worker, Push.
 */
export function isPushSupported(): boolean {
  return (
    Boolean(env.firebaseProjectId && env.firebaseVapidKey && env.firebaseApiKey) &&
    typeof window !== "undefined" &&
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "PushManager" in window
  );
}

/**
 * Khởi tạo lười hoặc dùng lại Firebase app khi người dùng lấy token push.
 *
 * @returns App Firebase dùng cấu hình công khai của frontend.
 * @throws Error Khi SDK không tải được hoặc cấu hình Firebase không hợp lệ.
 */
async function getFirebaseApp() {
  const { initializeApp, getApps } = await import("firebase/app");
  return (
    getApps()[0] ??
    initializeApp({
      apiKey: env.firebaseApiKey,
      projectId: env.firebaseProjectId,
      messagingSenderId: env.firebaseMessagingSenderId,
      appId: env.firebaseAppId,
    })
  );
}

/**
 * Đăng ký service worker rồi lấy token FCM (tải lười SDK Firebase chỉ khi cần).
 *
 * @returns Token FCM, hoặc null khi không hỗ trợ / chưa cấp quyền.
 * @throws ApiError Khi chờ quá 5 giây hoặc lượt lấy token thuộc vòng đời đã đăng xuất.
 * @throws Error Khi SDK không lấy được token; caller xử lý bằng trạng thái lỗi/thử lại.
 */
export async function getPushToken(): Promise<string | null> {
  if (!isPushSupported() || Notification.permission !== "granted") return null;
  if (!pushTokenInFlight || pushTokenInFlight.generation !== tokenGeneration) {
    const generation = tokenGeneration;
    const pending = enqueueMessaging(async () => {
      if (generation !== tokenGeneration) throw createCancelledError();
      const token = await requestPushToken();
      if (generation !== tokenGeneration) throw createCancelledError();
      return token;
    });
    const operation = { generation, promise: pending };
    pushTokenInFlight = operation;
    /** Giải phóng đúng lượt đã xong, không xóa lượt mới đang chờ sau cleanup. */
    const release = () => {
      if (pushTokenInFlight === operation) pushTokenInFlight = null;
    };
    void pending.then(release, release);
  }
  // Timeout chỉ dừng caller; giữ single-flight nền để nút Thử lại không tạo SDK song song.
  return waitWithTimeout(pushTokenInFlight.promise);
}

/**
 * Thực hiện một lần lấy token dùng chung giữa chuông và thẻ cài đặt cùng mount.
 *
 * @returns Token Firebase đã gắn với service worker của repo.
 * @throws Error Khi tải SDK, đăng ký worker hoặc lấy token thất bại.
 */
async function requestPushToken(): Promise<string> {
  const [app, { getMessaging, getToken }] = await Promise.all([
    getFirebaseApp(),
    import("firebase/messaging"),
  ]);
  const registration = await navigator.serviceWorker.register(NOTIFICATION_SW_PATH);
  const messaging = getMessaging(app);
  const token = await getToken(messaging, {
    vapidKey: env.firebaseVapidKey,
    serviceWorkerRegistration: registration,
  });
  activeMessaging = messaging;
  return token;
}

/**
 * Hủy push subscription cũ, kể cả sau F5, mất cấu hình Firebase hoặc quyền thông báo đã bị thu hồi.
 * Chỉ dọn token qua SDK khi instance đã biết worker của repo; không tạo app/token/worker mới để đăng xuất.
 *
 * @throws Error Khi trình duyệt hoặc SDK hủy đăng ký thất bại; caller vẫn phải thu hồi phiên.
 * @throws ApiError Khi chờ quá 5 giây; cleanup nền vẫn đứng trước lượt đăng ký mới.
 */
export async function deletePushToken(): Promise<void> {
  tokenGeneration += 1;
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  const hadPendingToken = pushTokenInFlight !== null;
  const immediate = unsubscribeCurrentSubscription();
  // Callback có thể chờ SDK phía trước; nhận lỗi ngay để promise native không rò rejection.
  void immediate.catch(() => undefined);
  const pending = enqueueMessaging(async () => {
    // Nếu SDK cũ vừa tạo subscription muộn thì dọn lại trước khi lượt lấy token mới được chạy.
    const nativeTasks = hadPendingToken
      ? [immediate, unsubscribeCurrentSubscription()]
      : [immediate];
    const results = await Promise.allSettled([...nativeTasks, clearActiveMessagingToken()]);
    const nativeResult = results[nativeTasks.length - 1];
    const sdkResult = results[nativeTasks.length];
    if (nativeResult.status === "rejected") throw nativeResult.reason;
    if (sdkResult.status === "rejected") throw sdkResult.reason;
  });
  // Không giữ đăng xuất chờ vô hạn; hàng đợi nền vẫn bảo vệ thứ tự cleanup → đăng ký mới.
  await waitWithTimeout(pending);
}

/**
 * Hủy subscription của worker repo bằng API trình duyệt, không tạo worker/token mới.
 *
 * @throws Error Khi tìm hoặc hủy subscription thất bại.
 */
async function unsubscribeCurrentSubscription(): Promise<void> {
  const registration = await navigator.serviceWorker.getRegistration(NOTIFICATION_SW_PATH);
  const subscription = await registration?.pushManager?.getSubscription();
  if (subscription) await subscription.unsubscribe();
}

/**
 * Dọn token SDK chỉ trên instance đã biết worker repo, không kích hoạt worker mặc định sau F5.
 *
 * @throws Error Khi tải SDK hoặc hủy token tại nhà cung cấp thất bại.
 */
async function clearActiveMessagingToken(): Promise<void> {
  const messaging = activeMessaging;
  activeMessaging = null;
  if (messaging) {
    const { deleteToken } = await import("firebase/messaging");
    await deleteToken(messaging);
  }
}
