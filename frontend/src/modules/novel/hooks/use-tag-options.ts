/**
 * Hook truy vấn toàn bộ thẻ làm danh mục lựa chọn (options).
 */

import { useQuery } from "@tanstack/react-query";

import { usePermission } from "@/modules/system/hooks/use-permission";

import { novelKeys } from "../constants/query-keys";
import { TAG_PERMISSIONS } from "../permissions/tag-permission";
import { tagService } from "../services/tag.service";

/**
 * Hook tải toàn bộ thẻ để đưa vào danh mục lựa chọn của form truyện.
 *
 * @returns Mảng options chứa `{ value: id, label: name }`.
 */
export function useTagOptions() {
  const canRead = usePermission(TAG_PERMISSIONS.read);
  const query = useQuery({
    queryKey: novelKeys.tag.list({ all: true }),
    /**
     * Thực hiện `tagService.listAll` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `tagService.listAll`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => tagService.listAll({}, signal),
    staleTime: 60_000,
    enabled: canRead,
  });

  const options = (query.data ?? []).map((item) => ({
    value: item.id,
    label: item.name,
  }));

  return { ...query, options };
}
