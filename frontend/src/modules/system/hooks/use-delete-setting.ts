"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { settingKeys } from "../constants/query-keys";
import { settingService } from "../services/setting.service";

/**
 * Quản lý thao tác ghi cấu hình hệ thống, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa một cài đặt (hệ thống quay về giá trị mặc định trong code).
 */
export function useDeleteSetting() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `settingService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => settingService.delete(id),
    invalidate: [settingKeys.all, settingKeys.public()],
    success: "deleted",
  });
}
