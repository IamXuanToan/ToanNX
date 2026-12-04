/**
 * Hook truy vấn chi tiết một tiểu thuyết trong trang quản trị.
 */

import { useQuery } from "@tanstack/react-query";

import { novelKeys } from "../constants/query-keys";
import { novelService } from "../services/novel.service";
import type { NovelDetail } from "../types/novel.types";

/**
 * Hook truy vấn thông tin chi tiết tiểu thuyết theo ID.
 *
 * @param id - UUID của tiểu thuyết.
 * @param enabled - Điều kiện kích hoạt query.
 * @returns State query thông tin tiểu thuyết.
 */
export function useNovel(id: string, enabled = true) {
  return useQuery<NovelDetail>({
    queryKey: novelKeys.novel.detail(id),
    /**
     * Thực hiện `novelService.get` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `novelService.get`; lỗi API được chuyển tới cơ chế xử lý lỗi của React
     * Query.
     */
    queryFn: ({ signal }) => novelService.get(id, signal),
    enabled: Boolean(id) && enabled,
  });
}
