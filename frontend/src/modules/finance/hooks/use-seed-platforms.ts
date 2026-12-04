"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { platformService } from "../services/platform.service";

/**
 * Quản lý thao tác ghi nền tảng thu nhập, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation tạo nền tảng mẫu.
 */
export function useSeedPlatforms() {
  return useResourceMutation<void, number>({
    /**
     * Thực hiện `platformService.seedDefaults` cho thao tác ghi dữ liệu.
     *
     * @returns Dữ liệu phản hồi của `platformService.seedDefaults`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: () => platformService.seedDefaults(),
    invalidate: [financeKeys.all],
    success: "saved",
  });
}
