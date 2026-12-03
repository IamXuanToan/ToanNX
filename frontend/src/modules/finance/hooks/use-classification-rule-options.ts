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
    /**
     * Thực hiện `classificationRuleService.listAll` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `classificationRuleService.listAll`; lỗi API được chuyển tới cơ chế xử
     * lý lỗi của React Query.
     */
    queryFn: ({ signal }) =>
      classificationRuleService.listAll({ platform: platformId, ordering: "-priority" }, signal),
    enabled: enabled && Boolean(platformId),
  });
}
