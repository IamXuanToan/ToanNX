"use client";

import { useListQuery } from "@/shares/hooks/use-list-query";

import { pageKeys } from "../constants/query-keys";
import { pageService } from "../services/page.service";
import type { PageFilters } from "../types/page.types";

/**
 * Danh sách trang tùy chỉnh.
 *
 * @param filters - Bộ lọc và phân trang.
 * @param options - Cờ enabled để caller chờ tài khoản/quyền trước khi tải.
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Truy vấn danh sách trang.
 */
export function usePages(filters: PageFilters, options: { enabled?: boolean } = {}) {
  return useListQuery(
    pageKeys.list(filters),
    (signal) => pageService.list(filters, signal),
    options,
  );
}
