"use client";

/**
 * @file Canvas chứa trình duyệt xem trước độc lập cùng trạng thái tải và thao tác thử lại.
 */

import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { Button } from "@/shares/components/ui/button";
import { cn } from "cn";
import type { PublicPage } from "../../types/page.types";
import type { PagePreviewDevice } from "../../constants/page-preview";
import { usePagePreviewViewport } from "./hooks/use-page-preview-viewport";

/**
 * Hiển thị trình duyệt có viewport cố định, độc lập với breakpoint của màn chỉnh sửa.
 *
 * @param props - Nháp, thiết bị, trạng thái phóng to và callback đồng bộ query/đóng khung.
 * @param props.page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
 * @param props.device - Giá trị thiết bị của phần giao diện hiện tại.
 * @param props.expanded - Trạng thái mở rộng nội dung chi tiết. Mặc định `false`.
 * @param props.search - Từ khóa tìm kiếm hiện tại.
 * @param props.onSearchChange - Callback cho tương tác `onSearchChange`, do component cha cung cấp.
 * @param props.onRequestClose - Callback cho tương tác `onRequestClose`, do component cha cung cấp.
 * @returns Canvas thu phóng chứa iframe cùng trạng thái tải, lỗi và thao tác thử lại.
 */
export function PagePreviewViewport({
  page,
  device,
  expanded = false,
  search,
  onSearchChange,
  onRequestClose,
}: {
  page: PublicPage;
  device: PagePreviewDevice;
  expanded?: boolean;
  search: string;
  onSearchChange: (search: string) => void;
  onRequestClose?: () => void;
}) {
  const t = useTranslations("utilities.customPages.pages");
  const { containerRef, iframeRef, ready, failed, retry, loadKey, dimensions, scale, src } =
    usePagePreviewViewport({ page, device, search, onSearchChange, onRequestClose });
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="text-muted-foreground flex items-center justify-between gap-2 text-xs">
        <span>
          {dimensions.width} × {dimensions.height} px
        </span>
        <span>{t("previewScale", { percent: Math.round(scale * 100) })}</span>
      </div>
      <div
        ref={containerRef}
        data-page-preview-canvas
        style={
          expanded
            ? undefined
            : {
                aspectRatio: `${dimensions.width} / ${dimensions.height}`,
                maxHeight: "min(72svh, 760px)",
              }
        }
        className={cn(
          "bg-muted/40 relative flex w-full items-center justify-center overflow-hidden rounded-xl border",
          expanded ? "min-h-0 flex-1" : "min-h-80",
        )}
      >
        {failed && !ready ? (
          <div
            role="alert"
            className="text-muted-foreground absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-sm"
          >
            <p>{t("previewLoadError")}</p>
            <Button type="button" variant="outline" onClick={retry}>
              {t("previewRetry")}
            </Button>
          </div>
        ) : !ready ? (
          <div
            role="status"
            className="text-muted-foreground absolute inset-0 flex items-center justify-center gap-2 text-sm"
          >
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            {t("previewLoading")}
          </div>
        ) : null}
        <div
          className="outline-border bg-background relative shrink-0 overflow-hidden rounded-lg shadow-sm outline outline-1"
          style={{
            width: dimensions.width * scale,
            height: dimensions.height * scale,
            visibility: ready && scale ? "visible" : "hidden",
          }}
        >
          <iframe
            key={loadKey}
            ref={iframeRef}
            src={src}
            title={t("livePreviewTitle", { title: page.title })}
            data-page-preview-iframe
            width={dimensions.width}
            height={dimensions.height}
            className="bg-background absolute top-0 left-0 origin-top-left border-0"
            style={{
              width: dimensions.width,
              height: dimensions.height,
              transform: `scale(${scale})`,
            }}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
          />
        </div>
      </div>
    </div>
  );
}
