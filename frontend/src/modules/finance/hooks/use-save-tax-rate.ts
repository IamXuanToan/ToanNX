"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { platformTaxRateService } from "../services/platform-tax-rate.service";
import type {
  PlatformTaxRateInput,
  PlatformTaxRateMutation,
} from "../types/platform-tax-rate.types";

/**
 * Quản lý thao tác ghi `save-tax-rate`, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation thêm/sửa mốc khấu trừ (kết quả có giao dịch bị ảnh hưởng).
 */
export function useSaveTaxRate() {
  return useResourceMutation<
    { platformId: string; rateId?: string; input: PlatformTaxRateInput },
    PlatformTaxRateMutation
  >({
    /**
     * Thực hiện `platformTaxRateService.update` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `platformId`, `rateId`, `input`.
     * @param options.platformId - Khóa chính nền tảng thu nhập liên quan.
     * @param options.rateId - Khóa chính mốc khấu trừ đang xử lý.
     * @param options.input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `platformTaxRateService.update`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: ({ platformId, rateId, input }) =>
      rateId
        ? platformTaxRateService.update(platformId, rateId, input)
        : platformTaxRateService.create(platformId, input),
    invalidate: [financeKeys.all],
    success: "saved",
  });
}
