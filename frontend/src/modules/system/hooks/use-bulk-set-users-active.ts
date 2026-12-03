"use client";

import { authKeys } from "@/modules/system/constants/query-keys";
import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { accountKeys } from "../constants/query-keys";
import { userService } from "../services/user.service";

const INVALIDATE = [accountKeys.all, authKeys.me()];

/**
 * Mutation khóa hoặc mở khóa nhiều người dùng hàng loạt.
 *
 * @returns Mutation cập nhật trạng thái hoạt động hàng loạt.
 */
export function useBulkSetUsersActive() {
  return useResourceMutation({
    /**
     * Thực hiện `userService.bulkSetActive` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `ids`, `isActive`.
     * @param options.ids - Danh sách khóa chính các bản ghi được chọn.
     * @param options.isActive - Trạng thái kích hoạt mới cần áp dụng.
     * @returns Dữ liệu phản hồi của `userService.bulkSetActive`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: ({ ids, isActive }: { ids: string[]; isActive: boolean }) =>
      userService.bulkSetActive(ids, isActive),
    invalidate: INVALIDATE,
    success: "bulkUpdated",
  });
}
