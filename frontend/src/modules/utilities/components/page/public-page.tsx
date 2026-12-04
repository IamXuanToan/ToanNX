"use client";

import { Loader2 } from "lucide-react";
import { notFound } from "next/navigation";
import { useMemo } from "react";

import { keysToCamel } from "@/shares/lib/api/case-conversion";

import { usePublicPage } from "../../hooks/use-public-page";
import type { PublicPage as PublicPageData } from "../../types/page.types";
import { PublicFeedbackWidget } from "../feedback/public-feedback-widget";
import { PageRendererDispatcher } from "./page-renderer-dispatcher";
import { PreviewNotice } from "./preview-notice";

/**
 * Trang công khai đã render: tự động điều phối renderer theo `pageType`.
 * Hỗ trợ fetch trực tiếp phía client qua `usePublicPage` khi không truyền sẵn `initialPage`.
 *
 * @param props - Dữ liệu công khai hoặc segment + slug và cờ hiện thông báo bản nháp.
 * @param props.page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
 * @param props.segment - Đoạn đường dẫn giữa của trang tùy chỉnh.
 * @param props.slug - Slug công khai dùng để tra cứu tài nguyên.
 * @param props.showPreviewNotice - Cờ hiển thị thông báo nội dung đang ở chế độ xem trước. Mặc định `false`.
 * @returns Trang đã render.
 */
export function PublicPage({
  page: initialPage,
  segment,
  slug,
  showPreviewNotice = false,
}: {
  page?: PublicPageData | null;
  segment?: string;
  slug?: string;
  showPreviewNotice?: boolean;
}) {
  const query = usePublicPage(segment ?? "", slug ?? "", !initialPage && Boolean(segment && slug));
  const rawPage = initialPage ?? query.data ?? null;

  const page = useMemo(() => {
    if (!rawPage) return null;
    return {
      ...rawPage,
      contentConfig: keysToCamel<Record<string, unknown>>(
        (rawPage.contentConfig as Record<string, unknown>) ?? {},
      ),
      styleConfig: keysToCamel<Record<string, unknown>>(
        (rawPage.styleConfig as Record<string, unknown>) ?? {},
      ),
      responsiveConfig: keysToCamel<Record<string, unknown>>(
        (rawPage.responsiveConfig as Record<string, unknown>) ?? {},
      ),
    } as PublicPageData;
  }, [rawPage]);

  if (!initialPage && query.isLoading) {
    return (
      <div className="flex h-svh w-full items-center justify-center p-6">
        <Loader2 className="text-primary size-10 animate-spin" />
      </div>
    );
  }

  if (!page) {
    if (query.isError) notFound();
    return null;
  }

  return (
    <div className="[&>main]:min-h-svh">
      <PageRendererDispatcher page={page} />
      {showPreviewNotice && page.preview ? <PreviewNotice status={page.status} /> : null}
      {!page.preview ? (
        <PublicFeedbackWidget targetType="PAGE" targetId={page.id} targetTitle={page.title} />
      ) : null}
    </div>
  );
}
