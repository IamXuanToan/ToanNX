import { create } from "zustand";

/** Cờ giao diện của phiên, không chứa token hay dữ liệu người dùng được lưu bởi React Query. */
type AuthStoreState = {
  /** True khi refresh bị từ chối 401: phiên đã hết, UI cần đưa người dùng về trang đăng nhập. */
  sessionExpired: boolean;
  /** True khi người dùng đang thực hiện đăng xuất chủ động, không kích hoạt cảnh báo hết hạn phiên. */
  isLoggingOut: boolean;
  /** Đánh dấu phiên hết hạn (gọi từ apiClient, ngoài React). Bỏ qua nếu đang đăng xuất chủ động. */
  markSessionExpired: () => void;
  /** Bắt đầu luồng đăng xuất chủ động. */
  startLoggingOut: () => void;
  /** Xóa cờ sau khi đã xử lý (đăng nhập lại hoặc đã điều hướng). */
  resetSession: () => void;
};

/**
 * Trạng thái phiên phía client. Không lưu token (token nằm trong cookie HttpOnly);
 * dữ liệu người dùng nằm trong React Query (`authKeys.me()`).
 */
export const useAuthStore = create<AuthStoreState>((set, get) => ({
  sessionExpired: false,
  isLoggingOut: false,
  /** Đánh dấu hết phiên để UI xử lý, bỏ qua lỗi xác thực phát sinh trong lúc đăng xuất chủ động. */
  markSessionExpired: () => {
    if (get().isLoggingOut) return;
    set({ sessionExpired: true });
  },
  /** Bật cờ đăng xuất trước các request để không hiện cảnh báo hết phiên ngoài ý muốn. */
  startLoggingOut: () => set({ isLoggingOut: true }),
  /** Xóa trạng thái tạm khi đã xử lý xong đăng xuất hoặc đăng nhập thành công. */
  resetSession: () => set({ sessionExpired: false, isLoggingOut: false }),
}));
