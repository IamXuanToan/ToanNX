"use client";

import { useQuery } from "@tanstack/react-query";

import { pagePathKeys } from "../constants/query-keys";
import { pagePathService } from "../services/page-path.service";

/**
 * Lấy chi tiết một đường dẫn giữa.
 *
 * @param id - Id đường dẫn giữa.
 * @param enabled - Tải khi cần.
 * @returns Truy vấn React Query chi tiết đường dẫn giữa.
 */
export function usePagePath(id: string, enabled = true) {
  return useQuery({
    queryKey: pagePathKeys.detail(id),
    /**
     * Thực hiện `pagePathService.get` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `pagePathService.get`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => pagePathService.get(id, signal),
    enabled,
  });
}
