"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { sepayConnectionService } from "../services/sepay-connection.service";
import type { SepayStatus } from "../types/sepay.types";

/**
 * Quản lý thao tác ghi kết nối SePay, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation lưu token / bật tắt kết nối.
 */
export function useSaveSepayConnection() {
  return useResourceMutation<{ token?: string; isActive?: boolean }, SepayStatus>({
    /**
     * Thực hiện `sepayConnectionService.save` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `sepayConnectionService.save`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: (input) => sepayConnectionService.save(input),
    invalidate: [financeKeys.all],
    success: "saved",
  });
}
