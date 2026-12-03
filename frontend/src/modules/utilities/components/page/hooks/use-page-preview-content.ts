"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PAGE_PREVIEW_MESSAGE } from "../../../constants/page-preview";
import { PAGE_TYPE } from "../../../constants/page-constants";
import type { PublicPage } from "../../../types/page.types";

/**
 * Nhận nháp chỉ từ cửa sổ cha cùng origin; không tải hoặc lưu bản ghi từ API.
 *
 * @returns Nháp trang nhận từ cửa sổ cha, null khi chưa có thông điệp hợp lệ.
 */
export function usePagePreviewContent() {
  const [page, setPage] = useState<PublicPage | null>(null);
  const search = useSearchParams().toString();
  useEffect(() => {
    if (!page || window.parent === window) return;
    window.parent.postMessage(
      { type: PAGE_PREVIEW_MESSAGE.state, search: window.location.search.slice(1) },
      window.location.origin,
    );
  }, [page, search]);
  useEffect(() => {
    if (window.parent === window) return;
    /**
     * Nhận nháp từ cửa sổ cha cùng origin và đồng bộ query của khung xem trước.
     *
     * @param event - Sự kiện trình duyệt cần kiểm nguồn hoặc trạng thái đã xử lý.
     */
    const receive = (event: MessageEvent) => {
      if (
        event.origin !== window.location.origin ||
        event.source !== window.parent ||
        event.data?.type !== PAGE_PREVIEW_MESSAGE.update
      )
        return;
      const value = event.data.page;
      if (
        !value ||
        typeof value !== "object" ||
        typeof value.title !== "string" ||
        !Object.values(PAGE_TYPE).includes(value.pageType) ||
        !value.content ||
        typeof value.content !== "object"
      )
        return;
      setPage({ ...value, preview: true });
      const nextSearch = event.data.search;
      if (
        typeof nextSearch === "string" &&
        nextSearch.length <= 4000 &&
        nextSearch !== window.location.search.slice(1)
      )
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}`,
        );
    };
    window.addEventListener("message", receive);
    /**
     * Báo cửa sổ cha đóng xem trước khi Escape chưa được thành phần con xử lý.
     *
     * @param event - Sự kiện trình duyệt cần kiểm nguồn hoặc trạng thái đã xử lý.
     */
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      queueMicrotask(() => {
        if (!event.defaultPrevented)
          window.parent.postMessage({ type: PAGE_PREVIEW_MESSAGE.close }, window.location.origin);
      });
    };
    window.addEventListener("keydown", onKeyDown);
    window.parent.postMessage({ type: PAGE_PREVIEW_MESSAGE.ready }, window.location.origin);
    return () => {
      window.removeEventListener("message", receive);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);
  return { page };
}
