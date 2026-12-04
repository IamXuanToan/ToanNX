"use client";

import { authKeys } from "@/modules/system/constants/query-keys";
import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { accountKeys } from "../constants/query-keys";
import { userService } from "../services/user.service";

const INVALIDATE = [accountKeys.all, authKeys.me()];

/**
 * Mutation xóa mềm nhiều người dùng hàng loạt.
 *
 * @returns Mutation xóa nhiều người dùng.
 */
export function useBulkDeleteUsers() {
  return useResourceMutation({
    /**
     * Thực hiện `userService.bulkDelete` cho thao tác ghi dữ liệu.
     *
     * @param ids - Danh sách khóa chính các bản ghi được chọn.
     * @returns Dữ liệu phản hồi của `userService.bulkDelete`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (ids: string[]) => userService.bulkDelete(ids),
    invalidate: INVALIDATE,
    success: "bulkDeleted",
  });
}
