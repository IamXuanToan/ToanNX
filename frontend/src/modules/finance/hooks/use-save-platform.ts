"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { platformService } from "../services/platform.service";
import type { Platform, PlatformInput } from "../types/platform.types";

/**
 * Quản lý thao tác ghi nền tảng thu nhập, trạng thái chờ và cập nhật cache liên quan.
 *
 * @param id - Có id thì sửa, không thì tạo.
 * @returns Mutation lưu nền tảng (form tự báo lỗi theo field).
 */
export function useSavePlatform(id?: string) {
  return useResourceMutation<PlatformInput, Platform>({
    /**
     * Thực hiện `platformService.update` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `platformService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (input) => (id ? platformService.update(id, input) : platformService.create(input)),
    invalidate: [financeKeys.all],
    toastError: false,
  });
}
