"use client";

import { useQuery } from "@tanstack/react-query";

import { callbackKeys } from "../constants/query-keys";
import { callbackService } from "../services/callback.service";

/**
 * Quản lý truy vấn callback tích hợp, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @returns Truy vấn danh mục callback.
 */
export function useCallbacks() {
  return useQuery({
    queryKey: callbackKeys.all,
    /**
     * Thực hiện `callbackService.list` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `callbackService.list`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => callbackService.list(signal),
  });
}
