"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { useRouter } from "@/i18n/navigation";
import { LOGOUT_RESULT_TOAST_ID, SESSION_EXPIRED_TOAST_ID } from "@/shares/constants/auth-session";
import { useAuthStore } from "@/store/auth-store";

import { SYSTEM_ROUTES } from "../constants/routes";
import { unregisterPushDevice } from "../lib/unregister-push-device";
import { authService } from "../services/auth.service";

/**
 * Đăng xuất (một hoặc mọi thiết bị): thu hồi phiên, xóa cache nhạy cảm, về trang đăng nhập.
 * Kích hoạt cờ isLoggingOut để ngăn các cảnh báo hết hạn phiên giả mạo khi client xóa cookie.
 * Chỉ báo thành công khi API hoàn tất; API lỗi vẫn xóa dữ liệu client nhưng báo chưa đăng xuất trên server.
 *
 * @returns Mutation React Query; biến `all` = true để đăng xuất mọi thiết bị.
 */
export function useLogout() {
  const t = useTranslations("system.auth.session");
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    /**
     * Bắt đầu đăng xuất và gỡ thiết bị push trước khi thu hồi phiên.
     *
     * @param all - True để thu hồi mọi phiên; mặc định chỉ phiên hiện tại.
     * @returns Promise hoàn tất lời gọi API đăng xuất.
     */
    mutationFn: async (all: boolean = false) => {
      useAuthStore.getState().startLoggingOut();
      await unregisterPushDevice();
      return all ? authService.logoutAll() : authService.logout();
    },
    /**
     * Dọn dữ liệu riêng tư và báo đúng kết quả trước khi về trang đăng nhập.
     *
     * @param _data - Kết quả API, không cần dùng vì endpoint không trả dữ liệu.
     * @param error - Lỗi API hoặc gỡ thiết bị push; có lỗi thì không khẳng định đã thu hồi phiên.
     * @param variables - Cờ đăng xuất mọi thiết bị của lần gọi này.
     */
    onSettled: (_data, error, variables) => {
      // Dù API lỗi (mạng), vẫn xóa dữ liệu phía client và rời khu vực quản trị.
      queryClient.clear();
      useAuthStore.getState().resetSession();
      toast.dismiss(SESSION_EXPIRED_TOAST_ID);
      if (error) {
        toast.error(t("logoutFailed"), { id: LOGOUT_RESULT_TOAST_ID });
      } else {
        toast.success(variables ? t("logoutAllSuccess") : t("logoutSuccess"), {
          id: LOGOUT_RESULT_TOAST_ID,
        });
      }
      router.replace(SYSTEM_ROUTES.login);
    },
  });
}
