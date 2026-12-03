"use client";

import { useInfiniteQuery } from "@tanstack/react-query";

import { journalKeys } from "../constants/query-keys";
import { journalEntryService } from "../services/journal-entry.service";

const RECORD_HISTORY_PAGE_SIZE = 10;

/**
 * Lấy lịch sử thay đổi của một bản ghi theo dạng phân trang nối tiếp (10 mục gần nhất trước,
 * bấm "Xem hoạt động cũ hơn" để tải thêm).
 *
 * @param path - Đường dẫn API lấy lịch sử (`…/{id}/history`).
 * @param enabled - Có quyền đọc bản ghi hay không.
 * @returns Truy vấn React Query Infinite lịch sử bản ghi, danh sách gộp và tổng số mốc.
 */
export function useRecordHistory(path: string, enabled = true) {
  const query = useInfiniteQuery({
    queryKey: [...journalKeys.record(path), "infinite"] as const,
    initialPageParam: 1,
    /**
     * Thực hiện `journalEntryService.forRecordPage` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `pageParam`, `signal`.
     * @param options.pageParam - Số trang do truy vấn vô hạn cung cấp cho lần tải hiện tại.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `journalEntryService.forRecordPage`; lỗi API được chuyển tới cơ chế xử
     * lý lỗi của React Query.
     */
    queryFn: ({ pageParam, signal }) =>
      journalEntryService.forRecordPage(
        path,
        { page: pageParam, pageSize: RECORD_HISTORY_PAGE_SIZE },
        signal,
      ),
    /**
     * Đọc dữ liệu `getNextPageParam` phục vụ hiển thị hoặc thao tác `record-history`.
     *
     * @param lastPage - Trang dữ liệu cuối cùng đã tải để suy ra trang kế tiếp.
     * @returns Số trang tiếp theo khi còn kết quả, hoặc undefined để React Query dừng tải thêm.
     */
    getNextPageParam: (lastPage) =>
      lastPage.pagination.page < lastPage.pagination.totalPages
        ? lastPage.pagination.page + 1
        : undefined,
    enabled,
  });

  const entries = query.data?.pages.flatMap((page) => page.items) ?? [];
  const total = query.data?.pages[0]?.pagination.total ?? entries.length;

  return {
    ...query,
    entries,
    total,
  };
}
