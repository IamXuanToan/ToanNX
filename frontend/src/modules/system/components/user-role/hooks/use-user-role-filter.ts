"use client";

import { useTableState } from "@/shares/hooks/use-table-state";

import { useRoleOptions } from "../../../hooks/use-iam-queries";

/**
 * Điều phối dữ liệu và các tương tác của giao diện người dùng.
 *
 * @returns Vai trò và state URL (chọn nhiều) của bộ lọc người dùng, ghép qua slot của page.
 */
export function useUserRoleFilter() {
  const query = useRoleOptions();
  const table = useTableState({ filterKeys: ["role"] });
  return {
    query,
    value: table.getFilterValues("role"),
    /**
     * Cập nhật trường hoặc trạng thái khi control phát giá trị mới.
     *
     * @param values - Các giá trị trường hiện tại của biểu mẫu hoặc phần tử dữ liệu.
     */
    onValueChange: (values: string[]) => table.setFilterValues("role", values),
  };
}
