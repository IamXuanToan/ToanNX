import { deletePushToken, getPushToken, isPushSupported } from "@/shares/lib/firebase-messaging";

import { pushDeviceService } from "../services/push-device.service";

/**
 * Gỡ trình duyệt này khỏi danh sách nhận push trước khi đăng xuất (thiết bị dùng chung không nhận thông báo
 * của người đã đăng xuất). Lỗi bỏ qua vì không được chặn đăng xuất.
 */
export async function unregisterPushDevice(): Promise<void> {
  try {
    if (isPushSupported() && Notification.permission === "granted") {
      const token = await getPushToken();
      if (token) await pushDeviceService.unregister(token);
    }
  } catch {
    // API hoặc đọc token lỗi không được bỏ bước hủy đăng ký trên trình duyệt dùng chung.
  }
  try {
    await deletePushToken();
  } catch {
    // Firebase lỗi vẫn phải cho request thu hồi phiên chạy; backend tự tắt token khi FCM báo hết hạn.
  }
}
