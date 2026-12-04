"use client";

import { useListQuery } from "@/shares/hooks/use-list-query";

import { financeKeys } from "../constants/query-keys";
import { incomeService } from "../services/income.service";
import type { IncomeFilters } from "../types/income.types";

/**
 * Quản lý truy vấn khoản thu, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param filters - Bộ lọc + phân trang.
 * @param options - Tùy chọn bật/tắt truy vấn.
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Danh sách
 * giao dịch thu nhập.
 */
export function useIncomes(filters: IncomeFilters, options: { enabled?: boolean } = {}) {
  return useListQuery(
    financeKeys.incomes.list(filters),
    (signal) => incomeService.list(filters, signal),
    options,
  );
}
