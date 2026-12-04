"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { workspaceKeys } from "../constants/query-keys";
import { subscriptionPaymentService } from "../services/subscription-payment.service";

/**
 * Quản lý thao tác ghi thanh toán gói định kỳ, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa mềm một kỳ thanh toán gia hạn.
 */
export function useDeleteSubscriptionPayment() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `subscriptionPaymentService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => subscriptionPaymentService.delete(id),
    invalidate: [workspaceKeys.all],
    success: "deleted",
  });
}
