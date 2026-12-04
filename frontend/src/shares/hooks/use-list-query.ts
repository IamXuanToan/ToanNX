"use client";

import { keepPreviousData, type QueryKey, useQuery } from "@tanstack/react-query";

/**
 * Truy vấn danh sách chuẩn: giữ dữ liệu trang trước khi đổi trang/bộ lọc (bảng không nháy trống).
 *
 * @param queryKey - Khóa (`<m>Keys.list(filters)`).
 * @param queryFn - Hàm gọi service.
 * @param options - `enabled` để chỉ tải khi có quyền.
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @param options.staleTime - Khoảng thời gian dữ liệu query được coi còn mới, tính bằng mili giây.
 * @returns Truy vấn React Query.
 */
export function useListQuery<T>(
  queryKey: QueryKey,
  queryFn: (signal: AbortSignal) => Promise<T>,
  options: { enabled?: boolean; staleTime?: number } = {},
) {
  return useQuery({
    queryKey,
    /**
     * Chuyển tín hiệu hủy của React Query cho service danh sách.
     *
     * @param context - Ngữ cảnh query chứa signal của lượt tải hiện tại.
     * @param context.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu do service danh sách trả về.
     */
    queryFn: ({ signal }) => queryFn(signal),
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
    staleTime: options.staleTime,
  });
}
