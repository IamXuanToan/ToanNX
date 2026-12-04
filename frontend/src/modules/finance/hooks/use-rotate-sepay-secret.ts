"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { sepayConnectionService } from "../services/sepay-connection.service";
import type { SepayStatus } from "../types/sepay.types";

/**
 * Quản lý thao tác ghi `rotate-sepay-secret`, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation tạo secret webhook mới.
 */
export function useRotateSepaySecret() {
  return useResourceMutation<void, SepayStatus>({
    /**
     * Thực hiện `sepayConnectionService.rotateSecret` cho thao tác ghi dữ liệu.
     *
     * @returns Dữ liệu phản hồi của `sepayConnectionService.rotateSecret`; lỗi API được chuyển tới cơ chế
     * xử lý lỗi của React Query.
     */
    mutationFn: () => sepayConnectionService.rotateSecret(),
    invalidate: [financeKeys.all],
    success: "saved",
  });
}
