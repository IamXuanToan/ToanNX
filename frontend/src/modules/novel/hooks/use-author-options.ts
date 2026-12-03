/**
 * Hook truy vấn toàn bộ tác giả làm danh mục lựa chọn (options).
 */

import { useQuery } from "@tanstack/react-query";

import { usePermission } from "@/modules/system/hooks/use-permission";

import { novelKeys } from "../constants/query-keys";
import { AUTHOR_PERMISSIONS } from "../permissions/author-permission";
import { authorService } from "../services/author.service";

/**
 * Hook tải toàn bộ tác giả để đưa vào danh mục lựa chọn của form truyện.
 *
 * @returns Mảng options chứa `{ value: id, label: name }`.
 */
export function useAuthorOptions() {
  const canRead = usePermission(AUTHOR_PERMISSIONS.read);
  const query = useQuery({
    queryKey: novelKeys.author.list({ all: true }),
    /**
     * Thực hiện `authorService.listAll` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `authorService.listAll`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => authorService.listAll({}, signal),
    staleTime: 60_000,
    enabled: canRead,
  });

  const options = (query.data ?? []).map((item) => ({
    value: item.id,
    label: item.name,
  }));

  return { ...query, options };
}
