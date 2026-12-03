"use client";

import { useQuery } from "@tanstack/react-query";

import { journalKeys } from "../constants/query-keys";
import { journalEntryService } from "../services/journal-entry.service";

/**
 * Lấy danh mục các module.model đã kích hoạt ghi nhật ký.
 *
 * @param enabled - Có quyền xem nhật ký hay không.
 * @returns Truy vấn React Query danh mục tài nguyên ghi nhật ký.
 */
export function useJournalResources(enabled = true) {
  return useQuery({
    queryKey: journalKeys.resources(),
    /**
     * Thực hiện `journalEntryService.resources` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `journalEntryService.resources`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    queryFn: ({ signal }) => journalEntryService.resources(signal),
    staleTime: Infinity,
    enabled,
  });
}
