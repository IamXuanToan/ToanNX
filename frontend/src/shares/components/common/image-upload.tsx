"use client";

import Image from "next/image";
import { cn } from "cn";
import { Images, ImageUp, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/shares/components/ui/button";

import type { UploadedFile } from "./image-upload.types";

/**
 * Hiển thị ảnh đại diện/logo và chọn ảnh có sẵn trong Thư viện qua callback của module.
 * Upload file chỉ thực hiện ở trang Thư viện.
 *
 * Thuộc tính `props["aria-label"]`: Nhãn trợ năng của phần tử khi nội dung trực quan chưa đủ mô tả.
 *
 * @param props - Ảnh hiện tại, callback chọn/gỡ, hình dạng và trạng thái.
 * @param props.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.shape - Hình dạng hiển thị của ảnh hoặc khung chọn. Mặc định `"circle"`.
 * @param props.fallback - Nội dung khi chưa có ảnh (chữ viết tắt tên…); mặc định icon ảnh.
 * @param props.hint - Nội dung hướng dẫn bổ sung cho trường nhập.
 * @param props.hideHint - Ẩn dòng chữ gợi ý bên dưới nếu đã có tooltip hoặc không cần hiển thị lộ thiên. Mặc định `false`.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.onChoose - Bộ chọn ảnh ngoài component; common không biết module hoặc API thư viện.
 * @param props.chooseLabel - Nhãn thao tác mở lựa chọn phần tử.
 * @returns Ô chọn ảnh.
 */
export function ImageUpload({
  value,
  onChange,
  shape = "circle",
  fallback,
  hint,
  hideHint = false,
  disabled,
  onChoose,
  chooseLabel,
  "aria-label": ariaLabel,
}: {
  value: UploadedFile | null;
  onChange: (value: UploadedFile | null) => void;
  shape?: "circle" | "square";
  /** Nội dung khi chưa có ảnh (chữ viết tắt tên…); mặc định icon ảnh. */
  fallback?: React.ReactNode;
  hint?: string;
  /** Ẩn dòng chữ gợi ý bên dưới nếu đã có tooltip hoặc không cần hiển thị lộ thiên. */
  hideHint?: boolean;
  disabled?: boolean;
  /** Bộ chọn ảnh ngoài component; common không biết module hoặc API thư viện. */
  onChoose?: () => void;
  chooseLabel?: string;
  "aria-label"?: string;
}) {
  const t = useTranslations("common.imageUpload");

  return (
    <div role="group" aria-label={ariaLabel} className="space-y-3">
      <div className="flex items-center gap-4">
        <div
          className={cn(
            "bg-muted text-muted-foreground relative flex size-20 shrink-0 items-center justify-center overflow-hidden border",
            shape === "circle" ? "rounded-full" : "rounded-2xl",
          )}
        >
          {value ? (
            <Image
              src={value.url}
              alt={value.alt || value.name || ""}
              fill
              sizes="80px"
              unoptimized
              className="object-cover"
            />
          ) : (
            (fallback ?? <ImageUp className="size-6" aria-hidden />)
          )}
        </div>
        <div className="flex min-w-0 flex-wrap gap-2">
          {onChoose ? (
            <Button type="button" variant="outline" disabled={disabled} onClick={onChoose}>
              <Images />
              {chooseLabel ?? t("choose")}
            </Button>
          ) : null}
          {value ? (
            <Button
              type="button"
              variant="ghost"
              disabled={disabled}
              onClick={() => onChange(null)}
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 />
              {t("remove")}
            </Button>
          ) : null}
        </div>
      </div>
      {!hideHint && (hint ?? t("hint")) ? (
        <p className="text-muted-foreground text-xs">{hint ?? t("hint")}</p>
      ) : null}
    </div>
  );
}

export type * from "./image-upload.types";
