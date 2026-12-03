"use client";

/**
 * @file Đồng bộ nháp với iframe và tính thu phóng mà không thay viewport logic của thiết bị.
 */

import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { getPathname } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import {
  PAGE_PREVIEW_DEVICES,
  PAGE_PREVIEW_MESSAGE,
  type PagePreviewDevice,
} from "../../../constants/page-preview";
import { UTILITIES_ROUTES } from "../../../constants/routes";
import type { PublicPage } from "../../../types/page.types";

/** Dữ liệu nháp và các điểm nối tương tác giữa khung thường với khung phóng to. */
interface PagePreviewViewportOptions {
  /** Nháp hiện tại, chỉ truyền qua cửa sổ cùng origin, không ghi API. */
  page: PublicPage;
  /** Thiết bị quyết định kích thước viewport logic trước khi thu phóng. */
  device: PagePreviewDevice;
  /** Query bộ lọc của xem trước, không phải query của form biên tập. */
  search: string;
  /** Nhận query mới để đồng bộ hai khung mà không tải lại iframe. */
  onSearchChange: (search: string) => void;
  /** Đóng cửa sổ phóng to khi iframe chuyển tiếp Escape chưa được xử lý. */
  onRequestClose?: () => void;
}

/**
 * Giữ nguyên viewport logic của iframe và thu phóng phần hiển thị theo diện tích khung.
 *
 * @param options - Nháp, thiết bị, bộ lọc và callback đồng bộ giữa hai khung xem trước.
 * @param options.page - Nháp hiện tại, chỉ truyền qua cửa sổ cùng origin, không ghi API.
 * @param options.device - Thiết bị quyết định kích thước viewport logic trước khi thu phóng.
 * @param options.search - Query bộ lọc của xem trước, không phải query của form biên tập.
 * @param options.onSearchChange - Nhận query mới để đồng bộ hai khung mà không tải lại iframe.
 * @param options.onRequestClose - Đóng cửa sổ phóng to khi iframe chuyển tiếp Escape chưa được xử lý.
 * @returns Ref khung/iframe; kích thước logic, tỷ lệ scale (0 khi chưa đo được), URL nội bộ;
 * trạng thái ready/failed và retry/loadKey để tải lại document mà vẫn giữ nháp.
 */
export function usePagePreviewViewport({
  page,
  device,
  search,
  onSearchChange,
  onRequestClose,
}: PagePreviewViewportOptions) {
  const locale = useLocale() as AppLocale;
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [bounds, setBounds] = useState({ width: 0, height: 0 });
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loadKey, setLoadKey] = useState(0);
  /** Bắt đầu lượt tải mới; loadKey thay document nhưng không làm mất nháp trong form. */
  const retry = () => {
    setReady(false);
    setFailed(false);
    setLoadKey((value) => value + 1);
  };
  useEffect(() => {
    if (ready) return;
    const timer = window.setTimeout(() => setFailed(true), 15000);
    return () => window.clearTimeout(timer);
  }, [ready, loadKey]);
  const dimensions = PAGE_PREVIEW_DEVICES[device];
  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    // Đo vùng chứa thay vì đổi viewport iframe: breakpoint vẫn phải giống trình duyệt thật.
    const observer = new ResizeObserver(([entry]) =>
      setBounds({ width: entry.contentRect.width, height: entry.contentRect.height }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    /** Gửi nháp mới nhất sau bắt tay hoặc cập nhật form, không điều hướng/tải lại iframe. */
    const sendPage = () =>
      iframeRef.current?.contentWindow?.postMessage(
        { type: PAGE_PREVIEW_MESSAGE.update, page: { ...page, preview: true }, search },
        window.location.origin,
      );
    /**
     * Phân luồng thông báo từ đúng document xem trước đang được điều khiển.
     *
     * @param event - Thông báo trình duyệt; chỉ nhận khi origin và cửa sổ nguồn đều khớp.
     */
    const onMessage = (event: MessageEvent) => {
      // Origin đúng chưa đủ: iframe khác trong cùng trang cũng có thể gửi message cùng origin.
      if (
        event.origin !== window.location.origin ||
        event.source !== iframeRef.current?.contentWindow
      )
        return;
      if (event.data?.type === PAGE_PREVIEW_MESSAGE.ready) {
        setReady(true);
        setFailed(false);
        sendPage();
      } else if (event.data?.type === PAGE_PREVIEW_MESSAGE.close) onRequestClose?.();
      else if (
        event.data?.type === PAGE_PREVIEW_MESSAGE.state &&
        typeof event.data.search === "string" &&
        event.data.search.length <= 4000
      )
        onSearchChange(event.data.search);
    };
    window.addEventListener("message", onMessage);
    // Gửi ngay cho document đã sẵn sàng; thông báo ready sẽ gửi lại nếu hydration chưa xong.
    sendPage();
    return () => window.removeEventListener("message", onMessage);
  }, [page, loadKey, search, onSearchChange, onRequestClose]);
  const scale =
    bounds.width && bounds.height
      ? Math.min(1, bounds.width / dimensions.width, bounds.height / dimensions.height)
      : 0;
  return {
    containerRef,
    iframeRef,
    ready,
    failed,
    retry,
    loadKey,
    dimensions,
    scale,
    src: getPathname({ href: UTILITIES_ROUTES.pagePreview, locale }),
  };
}
