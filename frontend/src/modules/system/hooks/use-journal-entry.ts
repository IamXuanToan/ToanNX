"use client";

import { useQuery } from "@tanstack/react-query";

import { journalKeys } from "../constants/query-keys";
import { journalEntryService } from "../services/journal-entry.service";

/**
 * Lấy chi tiết một mục nhật ký.
 *
 * @param id - Id mục nhật ký.
 * @returns Truy vấn React Query một mục nhật ký.
 */
export function useJournalEntry(id: string) {
  return useQuery({
    queryKey: journalKeys.entry(id),
    /**
     * Thực hiện `journalEntryService.get` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `journalEntryService.get`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    queryFn: ({ signal }) => journalEntryService.get(id, signal),
  });
}
