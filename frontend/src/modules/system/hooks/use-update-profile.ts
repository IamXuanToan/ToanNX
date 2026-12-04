"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { createCancelledError } from "@/shares/lib/api/safe-fetch";

import { authKeys } from "../constants/query-keys";
import { currentUserService } from "../services/current-user.service";
import type { CurrentUser, UpdateProfilePayload } from "../types/auth.types";

/**
 * Hook cập nhật thông tin hồ sơ của chính người dùng hiện tại qua PATCH `/system/auth/me`.
 * Cập nhật tức thì React Query cache và hiển thị thông báo toast chuẩn.
 *
 * @returns Trạng thái mutation cập nhật hồ sơ cá nhân.
 */
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const t = useTranslations("system.auth.profile");

  /**
   * Đọc chủ tài khoản hiện tại để chặn callback của phiên cũ ghi vào cache mới.
   *
   * @returns ID trong cache; undefined sau khi đăng xuất hoặc xóa danh tính.
   */
  const currentOwnerId = () => queryClient.getQueryData<CurrentUser>(authKeys.me())?.user.id;

  return useResourceMutation({
    /**
     * Gửi dữ liệu hồ sơ qua service tương ứng endpoint /auth/me.
     *
     * @param payload - Các trường cá nhân đã qua kiểm tra của form.
     * @returns Hồ sơ mới cùng vai trò và quyền từ server.
     * @throws ApiError Khi API lỗi hoặc kết quả bị hủy vì tài khoản hiện tại đã thay đổi.
     */
    mutationFn: async (payload: UpdateProfilePayload) => {
      const ownerId = currentOwnerId();
      if (!ownerId) throw createCancelledError();
      const updated = await currentUserService.update(payload);
      // Xóa mutation cache không dừng promise: bỏ dữ liệu của tài khoản cũ trước khi trả về form.
      if (ownerId !== currentOwnerId() || updated.user.id !== ownerId) throw createCancelledError();
      return updated;
    },
    // Cần đưa profile mới vào cache trước khi refetch để không dựng lại giá trị cũ của form.
    invalidate: [],
    /**
     * Chỉ thông báo cho đúng tài khoản đã cập nhật.
     *
     * @param updated - Hồ sơ từ response vừa hoàn tất.
     * @returns Thông báo đã dịch, hoặc false nếu danh tính đổi giữa hai callback mutation.
     */
    success: (updated) => currentOwnerId() === updated.user.id && t("successMessage"),
    /**
     * Nạp hồ sơ mới rồi làm mới đúng query danh tính, giữ nguyên cache nghiệp vụ khác.
     *
     * @param updated - Hồ sơ vừa được server cập nhật.
     */
    onSuccess: (updated: CurrentUser) => {
      if (currentOwnerId() !== updated.user.id) return;
      queryClient.setQueryData(authKeys.me(), updated);
      void queryClient.invalidateQueries({ queryKey: authKeys.me() });
    },
  });
}
