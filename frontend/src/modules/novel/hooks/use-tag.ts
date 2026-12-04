/**
 * Hook truy vấn chi tiết một thẻ phân loại.
 */

import { useQuery } from "@tanstack/react-query";

import { novelKeys } from "../constants/query-keys";
import { tagService } from "../services/tag.service";
import type { Tag } from "../types/tag.types";

/**
 * Hook truy vấn thông tin chi tiết thẻ theo ID.
 *
 * @param id - UUID của thẻ.
 * @param enabled - Điều kiện kích hoạt query.
 * @returns State query thông tin thẻ.
 */
export function useTag(id: string, enabled = true) {
  return useQuery<Tag>({
    queryKey: novelKeys.tag.detail(id),
    /**
     * Thực hiện `tagService.get` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `tagService.get`; lỗi API được chuyển tới cơ chế xử lý lỗi của React
     * Query.
     */
    queryFn: ({ signal }) => tagService.get(id, signal),
    enabled: Boolean(id) && enabled,
  });
}
