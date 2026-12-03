"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useAuthStore } from "@/store/auth-store";

import { authKeys } from "../constants/query-keys";
import { authService } from "../services/auth.service";
import type { LoginCredentials } from "../types/auth.types";

/**
 * Mutation đăng nhập; thành công thì ghi người dùng vào cache `authKeys.me()`.
 *
 * @returns Mutation React Query.
 */
export function useLogin() {
  const queryClient = useQueryClient();
  const resetSession = useAuthStore((state) => state.resetSession);
  return useMutation({
    /**
     * Gửi thông tin đăng nhập qua service xác thực.
     *
     * @param credentials - Identifier và mật khẩu của tài khoản cần đăng nhập.
     * @returns Người dùng hiện tại sau khi backend đặt cookie phiên.
     */
    mutationFn: (credentials: LoginCredentials) => authService.login(credentials),
    /**
     * Xóa cache của tài khoản trước rồi ghi danh tính mới để không lộ dữ liệu chéo tài khoản.
     *
     * @param current - Người dùng do API đăng nhập trả về.
     */
    onSuccess: (current) => {
      queryClient.clear();
      queryClient.setQueryData(authKeys.me(), current);
      resetSession();
    },
  });
}
