"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Button } from "@/shares/components/ui/button";
import { FieldError } from "@/shares/components/ui/field";
import { Input } from "@/shares/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/shares/components/ui/popover";

import { AppTooltip } from "./app-tooltip";
import { useUrlPopover } from "./hooks/use-url-popover";

/**
 * Ô nhập URL trong popover (liên kết, ảnh URL ngoài, video).
 *
 * @param props - Dữ liệu và callback của component, gồm `label`, `icon`, `disabled`, `initial` = "",
 * `onApply`, `error`, `onOpen`.
 * @param props.label - Nhãn hiển thị của trường hoặc thao tác.
 * @param props.icon - Biểu tượng cần kết xuất cho phần tử hiện tại.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.initial - Dữ liệu khởi tạo của bản ghi hoặc biểu mẫu. Mặc định `""`.
 * @param props.onApply - Callback cho tương tác `onApply`, do component cha cung cấp.
 * @param props.error - Lỗi nhận được từ request hoặc bước xử lý trước.
 * @param props.onOpen - Callback cho tương tác `onOpen`, do component cha cung cấp.
 * @returns Cây React hiển thị `url-popover` theo dữ liệu và trạng thái hiện tại.
 */
export function UrlPopover({
  label,
  icon,
  disabled,
  initial = "",
  onApply,
  error,
  onOpen,
}: {
  label: string;
  icon: ReactNode;
  disabled?: boolean;
  initial?: string;
  onApply: (value: string) => boolean;
  error: string;
  onOpen: () => void;
}) {
  const t = useTranslations("common.editor");
  const { open, value, setValue, handleOpenChange, applyValue, handleKeyDown } = useUrlPopover({
    initial,
    onApply,
    onOpen,
  });

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <AppTooltip content={label}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={label}
            disabled={disabled}
            className="rounded-lg"
          >
            {icon}
          </Button>
        </PopoverTrigger>
      </AppTooltip>
      <PopoverContent className="w-80 space-y-2 rounded-xl" align="start">
        <div className="flex gap-2" role="group" aria-label={label}>
          <Input
            aria-label={label}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="https://"
            autoFocus
            className="h-9"
          />
          <Button type="button" size="sm" onClick={applyValue} className="h-9 shrink-0">
            {t("apply")}
          </Button>
        </div>
        <FieldError>{error}</FieldError>
      </PopoverContent>
    </Popover>
  );
}
