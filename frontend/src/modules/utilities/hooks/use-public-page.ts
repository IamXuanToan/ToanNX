"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { pageKeys } from "../constants/query-keys";
import { pageService } from "../services/page.service";

/**
 * Lấy dữ liệu công khai của trang tùy chỉnh qua segment và slug (gọi API phía client).
 *
 * @param segment - Segment đường dẫn (ví dụ "p").
 * @param slug - Slug của trang.
 * @param enabled - Tải khi cần.
 * @returns Truy vấn React Query dữ liệu trang công khai.
 */
export function usePublicPage(segment: string, slug: string, enabled = true) {
  const query = useQuery({
    queryKey: pageKeys.public(segment, slug),
    /**
     * Tải Page công khai qua API hiển thị trong Network trình duyệt.
     *
     * @param options - Ngữ cảnh query chứa AbortSignal.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Promise dữ liệu trang công khai theo segment/slug.
     */
    queryFn: ({ signal }) => pageService.getPublic(segment, slug, signal),
    enabled: Boolean(segment && slug) && enabled,
    retry: false,
  });

  useEffect(() => {
    if (query.data) {
      document.title = query.data.seoTitle || query.data.title;
    }
  }, [query.data]);

  return query;
}
