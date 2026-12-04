"use client";

import { useCallback } from "react";

import { authService, sanitizeNextPath } from "../services/auth.service";

/**
 * Đổi mã OAuth (Google/GitHub) lấy phiên đăng nhập hoặc liên kết tài khoản. Không dùng React Query vì đây là
 * một lần đổi mã duy nhất khi mở trang callback (không cache, không retry).
 *
 * @returns `exchange(mode, provider, code, redirectUri)` và `sanitizeNext` (chặn chuyển hướng ra ngoài site).
 */
export function useSocialAuthExchange() {
  /**
   * Đổi mã OAuth lấy phiên đăng nhập hoặc liên kết tài khoản xã hội theo mode.
   * @param mode - link để liên kết vào tài khoản hiện tại; giá trị khác thực hiện đăng nhập xã hội.
   * @param provider - Mã nhà cung cấp OAuth mà API nhận diện.
   * @param code - Mã ủy quyền nhận từ callback OAuth.
   * @param redirectUri - Callback URI dùng khi đổi mã, phải khớp luồng OAuth đã bắt đầu.
   * @returns Promise kết quả linkSocialAccount hoặc socialLogin theo mode.
   * @throws {Error} Khi API từ chối đổi mã hoặc request không hoàn tất.
   */
  const exchange = useCallback(
    async (mode: string, provider: string, code: string, redirectUri: string) => {
      if (mode === "link") {
        return await authService.linkSocialAccount(provider, code, redirectUri);
      } else {
        return await authService.socialLogin(provider, code, redirectUri);
      }
    },
    [],
  );
  return { exchange, sanitizeNext: sanitizeNextPath };
}
