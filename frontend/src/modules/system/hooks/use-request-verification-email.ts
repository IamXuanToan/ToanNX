"use client";

import { useTranslations } from "next-intl";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { authService } from "../services/auth.service";

/**
 * Yêu cầu gửi thư xác minh với thông báo đã dịch và không làm mới cache nghiệp vụ.
 *
 * @returns Mutation không có đầu vào; caller chỉ bắt đầu cooldown sau khi thành công.
 */
export function useRequestVerificationEmail() {
  const t = useTranslations("system.auth.profile");
  return useResourceMutation({
    /**
     * Gửi yêu cầu cho tài khoản hiện tại qua service xác thực.
     *
     * @returns Thông báo hướng dẫn của backend sau khi tiếp nhận yêu cầu.
     */
    mutationFn: () => authService.sendVerificationEmail(),
    invalidate: [],
    /**
     * Lấy thông báo xác minh theo locale của giao diện.
     *
     * @returns Nội dung toast thành công.
     */
    success: () => t("verificationSentSuccess"),
  });
}
