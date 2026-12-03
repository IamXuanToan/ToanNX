"use client";

import { useQuery } from "@tanstack/react-query";

import { usePermission } from "@/modules/system/hooks/use-permission";

import { financeKeys } from "../constants/query-keys";
import { INCOME_PERMISSIONS } from "../permissions/income-permission";
import { incomeService } from "../services/income.service";
import type { IncomeFilters } from "../types/income.types";

/**
 * Tải các giao dịch được phép đọc để chọn liên kết trong hóa đơn.
 *
 * @param filters - Năm, nền tảng và trạng thái số tiền dùng để thu hẹp danh sách.
 * @param enabled - Chỉ tải khi form đã có đủ điều kiện lọc; vẫn kiểm quyền đọc.
 * @returns Query giao dịch theo thứ tự nhận mới nhất, hỗ trợ hủy request.
 */
export function useIncomeOptions(filters: IncomeFilters, enabled = true) {
  const canRead = usePermission(INCOME_PERMISSIONS.read);
  return useQuery({
    queryKey: financeKeys.incomes.options(filters),
    /**
     * Tải giao dịch phù hợp năm/nền tảng mà không giữ request đã bị hủy.
     *
     * @param options - Ngữ cảnh React Query chứa AbortSignal.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Promise danh sách giao dịch được phép liên kết vào hóa đơn.
     */
    queryFn: ({ signal }) =>
      incomeService.listAll({ ...filters, ordering: "-received_at" }, signal),
    enabled: enabled && canRead,
  });
}
