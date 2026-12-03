"use client";

import { useListQuery } from "@/shares/hooks/use-list-query";
import type { ListParams } from "@/shares/types/api.types";

import { currencyKeys } from "../constants/query-keys";
import { currencyService } from "../services/currency.service";

/**
 * Quản lý truy vấn `currencies`, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param filters - Bộ lọc.
 * @returns Danh sách tiền tệ.
 */
export function useCurrencies(filters: ListParams) {
  return useListQuery(currencyKeys.currencies.list(filters), (signal) =>
    currencyService.list(filters, signal),
  );
}
