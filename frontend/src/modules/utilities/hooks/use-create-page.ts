"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { pageKeys, pagePathKeys } from "../constants/query-keys";
import { pageService } from "../services/page.service";
import type { PageInput } from "../types/page.types";

const INVALIDATE = [pageKeys.all, pagePathKeys.all];

/**
 * Mutation tạo trang mới.
 *
 * @returns Mutation tạo trang.
 */
export function useCreatePage() {
  return useResourceMutation({
    /**
     * Thực hiện `pageService.create` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `pageService.create`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (input: PageInput) => pageService.create(input),
    invalidate: INVALIDATE,
    toastError: false,
  });
}
