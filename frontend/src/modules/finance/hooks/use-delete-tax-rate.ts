"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { platformTaxRateService } from "../services/platform-tax-rate.service";
import type { PlatformTaxRateMutation } from "../types/platform-tax-rate.types";

/**
 * Quản lý thao tác ghi `delete-tax-rate`, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa mốc khấu trừ.
 */
export function useDeleteTaxRate() {
  return useResourceMutation<{ platformId: string; rateId: string }, PlatformTaxRateMutation>({
    /**
     * Thực hiện `platformTaxRateService.remove` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `platformId`, `rateId`.
     * @param options.platformId - Khóa chính nền tảng thu nhập liên quan.
     * @param options.rateId - Khóa chính mốc khấu trừ đang xử lý.
     * @returns Dữ liệu phản hồi của `platformTaxRateService.remove`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: ({ platformId, rateId }) => platformTaxRateService.remove(platformId, rateId),
    invalidate: [financeKeys.all],
    success: "deleted",
  });
}
