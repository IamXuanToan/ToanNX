"use client";

import { usePagePreviewContent } from "./hooks/use-page-preview-content";
import { PublicPage } from "./public-page";

/**
 * Render trong document riêng, dùng cùng font, CSS, provider và renderer với trang công khai.
 *
 * @returns Renderer của bản nháp hoặc trạng thái chờ dữ liệu từ cửa sổ cha.
 */
export function PagePreviewContent() {
  const { page } = usePagePreviewContent();
  return page ? <PublicPage page={page} /> : null;
}
