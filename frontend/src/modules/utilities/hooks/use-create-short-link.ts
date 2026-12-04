"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { shortLinkKeys } from "../constants/query-keys";
import { shortLinkService } from "../services/short-link.service";
import type { ShortLinkInput } from "../types/short-link.types";

const INVALIDATE = [shortLinkKeys.all];

/**
 * Mutation tạo liên kết rút gọn mới.
 *
 * @returns Mutation tạo link rút gọn.
 */
export function useCreateShortLink() {
  return useResourceMutation({
    /**
     * Thực hiện `shortLinkService.create` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `shortLinkService.create`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: (input: ShortLinkInput) => shortLinkService.create(input),
    invalidate: INVALIDATE,
    toastError: false,
  });
}
