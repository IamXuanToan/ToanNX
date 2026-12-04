"use client";

import { ExternalLink, Maximize2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { Button } from "@/shares/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shares/components/ui/dialog";
import type { PublicPage } from "../../types/page.types";
import type { PagePreviewDevice } from "../../constants/page-preview";
import { PagePreviewControls } from "./page-preview-controls";
import { PagePreviewViewport } from "./page-preview-viewport";

/**
 * Xem nháp trong viewport trình duyệt riêng; kích thước thiết bị giữ nguyên khi phóng to.
 *
 * @param props - Nháp trang, thiết bị, callback đổi thiết bị và publicUrl tùy chọn để mở trang đã lưu.
 * @param props.page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
 * @param props.device - Giá trị thiết bị của phần giao diện hiện tại.
 * @param props.onDeviceChange - Callback cho tương tác `onDeviceChange`, do component cha cung cấp.
 * @param props.publicUrl - URL công khai để xem hoặc chia sẻ tài nguyên.
 * @returns Khung xem trước và dialog phóng to dùng chung thiết bị cùng bộ lọc.
 */
export function PagePreviewFrame({
  page,
  device,
  onDeviceChange,
  publicUrl,
}: {
  page: PublicPage;
  device: PagePreviewDevice;
  onDeviceChange: (device: PagePreviewDevice) => void;
  publicUrl?: string;
}) {
  const t = useTranslations("utilities.customPages.pages");
  const [expanded, setExpanded] = useState(false);
  const [previewSearch, setPreviewSearch] = useState("");
  const maximizeRef = useRef<HTMLButtonElement>(null);
  const savedUrl = publicUrl || page.canonicalUrl;
  const previewPage = useMemo(
    () => (savedUrl ? { ...page, canonicalUrl: savedUrl } : page),
    [page, savedUrl],
  );
  return (
    <>
      <section
        className="bg-muted/20 @container flex min-w-0 flex-col gap-3 rounded-2xl border p-3.5"
        aria-label={t("tabs.preview")}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
          <span className="text-sm font-semibold">{t("tabs.preview")}</span>
          <div className="flex flex-wrap items-center gap-1.5">
            <PagePreviewControls device={device} onDeviceChange={onDeviceChange} />
            <AppTooltip content={t("maximizePreview")}>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={t("maximizePreview")}
                ref={maximizeRef}
                onClick={() => setExpanded(true)}
              >
                <Maximize2 className="size-4" aria-hidden="true" />
              </Button>
            </AppTooltip>
            {savedUrl ? (
              <AppTooltip content={t("viewSavedPage")}>
                <Button type="button" variant="outline" size="icon" asChild>
                  <Link
                    href={savedUrl as never}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={t("viewSavedPage")}
                  >
                    <ExternalLink className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              </AppTooltip>
            ) : null}
          </div>
        </div>
        <PagePreviewViewport
          page={previewPage}
          device={device}
          search={previewSearch}
          onSearchChange={setPreviewSearch}
        />
        <p className="text-muted-foreground text-xs">{t("previewDraftHint")}</p>
      </section>
      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            maximizeRef.current?.focus();
          }}
          className="@container flex h-[94svh] max-h-none w-[96vw] max-w-none flex-col gap-3 overflow-hidden p-4 sm:max-w-[96vw]"
        >
          <DialogTitle className="pr-8 text-sm">
            {t("livePreviewTitle", { title: page.title })}
          </DialogTitle>
          <DialogDescription className="text-xs">{t("previewDraftHint")}</DialogDescription>
          <PagePreviewControls device={device} onDeviceChange={onDeviceChange} />
          <PagePreviewViewport
            page={previewPage}
            device={device}
            expanded
            onRequestClose={() => setExpanded(false)}
            search={previewSearch}
            onSearchChange={setPreviewSearch}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
