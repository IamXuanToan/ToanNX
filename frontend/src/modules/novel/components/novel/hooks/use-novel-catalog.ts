/**
 * Hook quản lý trạng thái tìm kiếm, lọc và phân trang của trang danh mục tiểu thuyết công khai.
 */

"use client";

import { useTableState } from "@/shares/hooks/use-table-state";

import { useNovels } from "../../../hooks/use-novels";
import { useReadingHistory } from "../../../hooks/use-reading-history";

const _CATALOG_PAGE_SIZE = 50;

/**
 * Quản lý danh mục tiểu thuyết, bộ lọc từ khóa, trạng thái và tiến độ đọc dở.
 *
 * @returns Trạng thái danh mục, danh sách truyện, từ khóa tìm kiếm và hàm thay đổi.
 */
export function useNovelCatalog() {
  const table = useTableState({
    pageSize: _CATALOG_PAGE_SIZE,
    ordering: "-created_at",
    filterKeys: ["status"],
  });
  const search = table.search.value;
  const status = table.extraFilters.status || "ALL";

  const { data: history } = useReadingHistory();

  const historyMap = new Map<string, number>();
  if (history) {
    for (const item of history) {
      if (item.novelId && !historyMap.has(item.novelId)) {
        historyMap.set(item.novelId, item.chapterNumber);
      }
    }
  }

  const query = useNovels({
    ...table.filters,
    status: status === "ALL" ? undefined : status,
  });

  const novels = query.data?.items ?? [];

  return {
    novels,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    pagination: query.data?.pagination,
    onPageChange: table.onPageChange,
    onPageSizeChange: table.onPageSizeChange,
    search,
    setSearch: table.search.onValueChange,
    status,
    /**
     * Áp bộ lọc trạng thái lên URL và quay về trang đầu.
     *
     * @param value - Trạng thái truyện, hoặc ALL để bỏ lọc.
     */
    setStatus: (value: string) => table.setFilter("status", value === "ALL" ? undefined : value),
    historyMap,
  };
}
