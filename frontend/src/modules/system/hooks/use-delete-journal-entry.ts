"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { journalKeys } from "../constants/query-keys";
import { journalEntryService } from "../services/journal-entry.service";

/**
 * Quản lý thao tác ghi lịch sử thay đổi, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xóa hẳn một mục nhật ký thay đổi.
 */
export function useDeleteJournalEntry() {
  return useResourceMutation<string, void>({
    /**
     * Thực hiện `journalEntryService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id) => journalEntryService.delete(id),
    invalidate: [journalKeys.all],
    success: "deleted",
  });
}
