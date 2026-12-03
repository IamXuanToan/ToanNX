"use client";

import { useQuery } from "@tanstack/react-query";

import { financeKeys } from "../constants/query-keys";
import { platformService } from "../services/platform.service";

/**
 * Quản lý truy vấn nền tảng thu nhập, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param id - Id bản ghi.
 * @returns Chi tiết nền tảng.
 */
export function usePlatform(id: string) {
  return useQuery({
    queryKey: financeKeys.platforms.detail(id),
    /**
     * Thực hiện `platformService.get` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `platformService.get`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => platformService.get(id, signal),
  });
}
