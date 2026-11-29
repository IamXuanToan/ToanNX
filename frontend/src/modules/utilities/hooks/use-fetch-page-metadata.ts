"use client";

import { useMutation } from "@tanstack/react-query";

import { pageService } from "../services/page.service";

/** Lấy metadata theo thao tác của người dùng; không tự tải khi render sản phẩm. */
export function useFetchPageMetadata() {
  return useMutation({
    mutationFn: (input: Parameters<typeof pageService.fetchMetadata>) =>
      pageService.fetchMetadata(...input),
  });
}
