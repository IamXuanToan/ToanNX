"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { settingKeys } from "../constants/query-keys";
import { settingService } from "../services/setting.service";
import type { SettingUpdateInput } from "../types/setting.types";

const INVALIDATE = [settingKeys.all, settingKeys.public()];

/**
 * Mutation cập nhật cấu hình hệ thống theo ID.
 *
 * @param id - Id cấu hình cần cập nhật.
 * @returns Mutation cập nhật cấu hình.
 */
export function useUpdateSetting(id: string) {
  return useResourceMutation({
    /**
     * Thực hiện `settingService.update` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `settingService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (input: SettingUpdateInput) => settingService.update(id, input),
    invalidate: INVALIDATE,
  });
}
