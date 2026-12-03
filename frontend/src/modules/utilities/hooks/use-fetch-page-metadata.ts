"use client";

import { useMutation } from "@tanstack/react-query";

import { pageService } from "../services/page.service";

/**
 * Lấy metadata theo thao tác của người dùng; không tự tải khi render sản phẩm.
 *
 * @returns Mutation cung cấp mutateAsync, trạng thái tải và lỗi; caller giữ nháp và xử lý thông báo.
 */
export function useFetchPageMetadata() {
  return useMutation({
    /**
     * Chuyển URL và nơi bán từ bản nháp đến service của model Page.
     *
     * @param input - Tuple URL và danh sách nơi bán tùy chọn.
     * @returns Metadata gợi ý hoặc lỗi API để caller giữ nguyên dữ liệu đang nhập.
     */
    mutationFn: (input: Parameters<typeof pageService.fetchMetadata>) =>
      pageService.fetchMetadata(...input),
  });
}
