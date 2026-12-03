/**
 * Hook truy vấn chi tiết tiểu thuyết dành riêng cho màn hình độc giả.
 */

import { useQuery } from "@tanstack/react-query";

import { novelKeys } from "../constants/query-keys";
import { novelService } from "../services/novel.service";
import type { NovelClientDetail } from "../types/novel.types";

// ============================================================================
// HOOK
// ============================================================================

/**
 * Hook lấy dữ liệu chi tiết tiểu thuyết cho độc giả.
 *
 * @param slug - Slug của tiểu thuyết.
 * @returns Query state chứa dữ liệu `NovelClientDetail`.
 */
export function useClientNovel(slug: string) {
  return useQuery<NovelClientDetail>({
    queryKey: novelKeys.clientNovel(slug),
    /**
     * Thực hiện `novelService.getClientNovel` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `novelService.getClientNovel`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    queryFn: ({ signal }) => novelService.getClientNovel(slug, signal),
    enabled: Boolean(slug),
    staleTime: 30_000,
  });
}
