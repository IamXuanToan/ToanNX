"use client";

import { useQuery } from "@tanstack/react-query";

import { usePermission } from "@/modules/system/hooks/use-permission";

import { novelKeys } from "../constants/query-keys";
import { NOVEL_PERMISSIONS } from "../permissions/novel-permission";
import { novelService } from "../services/novel.service";

/**
 * Tải danh mục truyện được phép đọc cho ô chọn truyện cha của chương mới.
 *
 * @param enabled - Chỉ tải khi form cần chọn truyện; chi tiết chương dùng tên truyện đã có.
 * @returns Trạng thái truy vấn và các lựa chọn theo tiêu đề.
 */
export function useNovelOptions(enabled = true) {
  const canRead = usePermission(NOVEL_PERMISSIONS.read);
  const query = useQuery({
    queryKey: novelKeys.novel.list({ all: true, ordering: "title" }),
    /**
     * Thực hiện `novelService.listAll` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `novelService.listAll`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => novelService.listAll({ ordering: "title" }, signal),
    staleTime: 60_000,
    enabled: enabled && canRead,
  });
  return {
    ...query,
    options: (query.data ?? []).map((novel) => ({ value: novel.id, label: novel.title })),
  };
}
