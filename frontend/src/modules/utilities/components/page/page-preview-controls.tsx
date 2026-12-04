"use client";

import { Laptop, Smartphone, Tablet } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/shares/components/ui/button";
import { PAGE_PREVIEW_DEVICES, type PagePreviewDevice } from "../../constants/page-preview";

/**
 * Bộ chọn thiết bị thống nhất giữa khung bên cạnh và cửa sổ phóng to.
 *
 * @param props - Thiết bị đang chọn và callback nhận thiết bị mới khi người dùng chuyển viewport.
 * @param props.device - Giá trị thiết bị của phần giao diện hiện tại.
 * @param props.onDeviceChange - Callback cho tương tác `onDeviceChange`, do component cha cung cấp.
 * @returns Nhóm nút chọn viewport mobile, tablet hoặc desktop.
 */
export function PagePreviewControls({
  device,
  onDeviceChange,
}: {
  device: PagePreviewDevice;
  onDeviceChange: (device: PagePreviewDevice) => void;
}) {
  const t = useTranslations("utilities.customPages.pages.previewDevices");
  const icons = { mobile: Smartphone, tablet: Tablet, desktop: Laptop };
  return (
    <div
      role="group"
      aria-label={t("label")}
      className="bg-background flex rounded-lg border p-0.5"
    >
      {(Object.keys(PAGE_PREVIEW_DEVICES) as PagePreviewDevice[]).map((value) => {
        const Icon = icons[value];
        return (
          <Button
            key={value}
            type="button"
            variant={device === value ? "secondary" : "ghost"}
            className="h-10 gap-1.5 px-2 text-xs"
            aria-label={t(value)}
            aria-pressed={device === value}
            onClick={() => onDeviceChange(value)}
          >
            <Icon className="size-3.5" aria-hidden="true" />
            <span className="hidden @sm:inline">{t(value)}</span>
          </Button>
        );
      })}
    </div>
  );
}
