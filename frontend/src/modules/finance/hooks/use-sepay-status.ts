"use client";

import { useQuery } from "@tanstack/react-query";

import { financeKeys } from "../constants/query-keys";
import { sepayConnectionService } from "../services/sepay-connection.service";

/**
 * Quản lý truy vấn `sepay-status`, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @returns Trạng thái kết nối SePay của mình.
 */
export function useSepayStatus() {
  return useQuery({
    queryKey: financeKeys.sepay(),
    /**
     * Thực hiện `sepayConnectionService.status` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `sepayConnectionService.status`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    queryFn: ({ signal }) => sepayConnectionService.status(signal),
  });
}
