"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { sepayConnectionService } from "../services/sepay-connection.service";

/**
 * Quản lý thao tác ghi kết nối SePay, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation kiểm token (trả số tài khoản).
 */
export function useTestSepayConnection() {
  return useResourceMutation<void, number>({
    /**
     * Thực hiện `sepayConnectionService.test` cho thao tác ghi dữ liệu.
     *
     * @returns Dữ liệu phản hồi của `sepayConnectionService.test`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: () => sepayConnectionService.test(),
    invalidate: [financeKeys.all],
    success: false,
  });
}
