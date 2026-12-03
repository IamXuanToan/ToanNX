"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { sepayConnectionService } from "../services/sepay-connection.service";

/**
 * Quản lý thao tác ghi kết nối SePay, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa kết nối.
 */
export function useDeleteSepayConnection() {
  return useResourceMutation<void, void>({
    /**
     * Thực hiện `sepayConnectionService.remove` cho thao tác ghi dữ liệu.
     */
    mutationFn: () => sepayConnectionService.remove(),
    invalidate: [financeKeys.all],
    success: "deleted",
  });
}
