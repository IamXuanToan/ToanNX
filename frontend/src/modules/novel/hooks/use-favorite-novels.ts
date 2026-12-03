/**
 * Hook truy vấn danh sách tiểu thuyết yêu thích của độc giả.
 */

import { useQuery } from "@tanstack/react-query";

import { novelKeys } from "../constants/query-keys";
import { favoriteService } from "../services/favorite.service";
import type { FavoriteItem } from "../types/favorite.types";

// ============================================================================
// HOOK
// ============================================================================

/**
 * Hook lấy danh sách truyện yêu thích của độc giả hiện tại.
 *
 * @returns Query state chứa mảng `FavoriteItem`.
 */
export function useFavoriteNovels() {
  return useQuery<FavoriteItem[]>({
    queryKey: novelKeys.favorites(),
    /**
     * Thực hiện `favoriteService.getFavorites` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `favoriteService.getFavorites`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    queryFn: ({ signal }) => favoriteService.getFavorites(signal),
    staleTime: 30_000,
  });
}
