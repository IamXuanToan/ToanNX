"use client";

import { useQuery } from "@tanstack/react-query";
import { financeKeys } from "../constants/query-keys";
import { classificationRuleService } from "../services/classification-rule.service";

/**
 * Lấy đủ quy tắc của một nền tảng cho popup quản lý, không cắt sau 100 bản ghi.
 *
 * @param platformId - ID nền tảng cần lấy đủ quy tắc.
 * @param enabled - Chỉ gửi request khi popup được mở và có quyền xem.
 * @returns Query danh sách đầy đủ, sử dụng signal của React Query.
 */
export function useClassificationRuleOptions(platformId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: financeKeys.rules.options({ platform: platformId }),
    queryFn: ({ signal }) =>
      classificationRuleService.listAll({ platform: platformId, ordering: "-priority" }, signal),
    enabled: enabled && Boolean(platformId),
  });
}
