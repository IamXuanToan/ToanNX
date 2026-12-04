"use client";

import { useQuery } from "@tanstack/react-query";

import { financeKeys } from "../constants/query-keys";
import { incomeService } from "../services/income.service";

/**
 * Quản lý truy vấn khoản thu, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param id - Id bản ghi.
 * @returns Chi tiết giao dịch.
 */
export function useIncome(id: string) {
  return useQuery({
    queryKey: financeKeys.incomes.detail(id),
    /**
     * Thực hiện `incomeService.get` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `incomeService.get`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => incomeService.get(id, signal),
  });
}
