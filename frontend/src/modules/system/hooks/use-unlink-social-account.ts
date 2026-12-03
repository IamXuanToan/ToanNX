"use client";

import { useTranslations } from "next-intl";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { authKeys } from "../constants/query-keys";
import { authService } from "../services/auth.service";

/**
 * Gỡ một liên kết xã hội, báo kết quả một lần và tải lại danh tính/liên kết.
 *
 * @returns Mutation nhận mã provider; backend kiểm chốt cách đăng nhập cuối cùng.
 */
export function useUnlinkSocialAccount() {
  const t = useTranslations("system.auth.profile");
  return useResourceMutation({
    /**
     * Gửi yêu cầu gỡ liên kết qua service xác thực.
     *
     * @param provider - Mã nhà cung cấp của liên kết cần gỡ.
     * @returns Promise hoàn tất khi backend đã gỡ liên kết.
     */
    mutationFn: (provider: string) => authService.unlinkSocialAccount(provider),
    invalidate: [authKeys.socialAccounts(), authKeys.me()],
    /**
     * Lấy thông báo đã dịch cho lần gỡ liên kết thành công.
     *
     * @returns Thông báo theo ngôn ngữ giao diện.
     */
    success: () => t("socialUnlinkSuccess"),
  });
}
