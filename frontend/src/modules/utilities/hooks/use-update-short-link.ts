"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { shortLinkKeys } from "../constants/query-keys";
import { shortLinkService } from "../services/short-link.service";
import type { ShortLinkInput } from "../types/short-link.types";

const INVALIDATE = [shortLinkKeys.all];

/**
 * Mutation sửa thông tin liên kết rút gọn.
 *
 * @param id - Id link.
 * @returns Mutation sửa link.
 */
export function useUpdateShortLink(id: string) {
  return useResourceMutation({
    /**
     * Thực hiện `shortLinkService.update` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `shortLinkService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: (input: Partial<ShortLinkInput>) => shortLinkService.update(id, input),
    invalidate: INVALIDATE,
    toastError: false,
  });
}
