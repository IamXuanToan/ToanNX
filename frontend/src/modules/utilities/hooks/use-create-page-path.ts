"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { pageKeys, pagePathKeys } from "../constants/query-keys";
import { pagePathService } from "../services/page-path.service";
import type { PagePathInput } from "../types/page-path.types";

const INVALIDATE = [pagePathKeys.all, pageKeys.all];

/**
 * Mutation tạo đường dẫn giữa mới.
 *
 * @returns Mutation tạo đường dẫn giữa.
 */
export function useCreatePagePath() {
  return useResourceMutation({
    /**
     * Thực hiện `pagePathService.create` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `pagePathService.create`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (input: PagePathInput) => pagePathService.create(input),
    invalidate: INVALIDATE,
    toastError: false,
  });
}
