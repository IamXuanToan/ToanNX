"use client";

import { useListQuery } from "@/shares/hooks/use-list-query";

import { financeKeys } from "../constants/query-keys";
import { classificationRuleService } from "../services/classification-rule.service";
import type { ClassificationRuleFilters } from "../types/classification-rule.types";

/**
 * Quản lý truy vấn quy tắc phân loại thu nhập, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param filters - Bộ lọc + phân trang.
 * @param options - Tùy chọn bật/tắt truy vấn.
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Danh sách quy
 * tắc nhận diện.
 */
export function useClassificationRules(
  filters: ClassificationRuleFilters,
  options: { enabled?: boolean } = {},
) {
  return useListQuery(
    financeKeys.rules.list(filters),
    (signal) => classificationRuleService.list(filters, signal),
    options,
  );
}
