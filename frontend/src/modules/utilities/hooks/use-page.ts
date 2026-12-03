"use client";

import { useQuery } from "@tanstack/react-query";

import { pageKeys } from "../constants/query-keys";
import { pageService } from "../services/page.service";

/**
 * Lấy chi tiết trang cho editor.
 *
 * @param id - Id trang.
 * @returns Truy vấn React Query chi tiết trang.
 */
export function usePage(id: string) {
  return useQuery({
    queryKey: pageKeys.detail(id),
    /**
     * Lấy snapshot editor và hủy request khi query không còn cần thiết.
     *
     * @param options - Ngữ cảnh query chứa AbortSignal.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Promise chi tiết Page qua service.
     */
    queryFn: ({ signal }) => pageService.get(id, signal),
  });
}
