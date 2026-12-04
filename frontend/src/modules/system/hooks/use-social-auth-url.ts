"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { authService } from "../services/auth.service";

/**
 * Lấy URL bắt đầu OAuth cho một nonce mới, không cache hoặc tự thử lại nonce.
 *
 * @returns Mutation nhận provider/state/callback và trả URL để caller kiểm trước điều hướng.
 */
export function useSocialAuthUrl() {
  return useResourceMutation({
    /**
     * Xin URL OAuth do backend kiểm origin callback và dựng theo cấu hình provider.
     *
     * @param input - Mã provider, nonce của lần liên kết và URL callback cùng origin frontend.
     * @param input.provider - Nhà cung cấp được chọn cho thao tác hiện tại.
     * @param input.state - Trạng thái nguồn cần chọn phần dữ liệu hoặc biểu diễn kết quả.
     * @param input.redirectUri - URL callback được dùng trong luồng OAuth.
     * @returns URL xác thực của nhà cung cấp.
     */
    mutationFn: (input: { provider: string; state: string; redirectUri: string }) =>
      authService.getSocialAuthUrl(input.provider, input.state, input.redirectUri),
    invalidate: [],
    success: false,
  });
}
