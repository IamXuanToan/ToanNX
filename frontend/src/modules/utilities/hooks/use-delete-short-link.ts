"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { shortLinkKeys } from "../constants/query-keys";
import { shortLinkService } from "../services/short-link.service";

const INVALIDATE = [shortLinkKeys.all];

/**
 * Mutation xóa mềm một liên kết rút gọn.
 *
 * @returns Mutation xóa link.
 */
export function useDeleteShortLink() {
  return useResourceMutation({
    /**
     * Thực hiện `shortLinkService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id: string) => shortLinkService.delete(id),
    invalidate: INVALIDATE,
    success: "deleted",
  });
}
