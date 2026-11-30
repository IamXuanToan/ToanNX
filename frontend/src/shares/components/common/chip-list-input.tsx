"use client";

import { cn } from "cn";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Button } from "@/shares/components/ui/button";

import type { ChipItemParseResult } from "./hooks/use-chip-list-input";
import { TagsInput } from "./tags-input";

/**
 * Danh sách giá trị được kiểm tra và định dạng, dùng chung khung thẻ với TagsInput.
 * Enter, dấu phẩy hoặc dán danh sách để thêm; các mốc mẫu vẫn chọn nhanh phía dưới.
 * @param props - Giá trị, bộ chuẩn hóa, sắp xếp, mẫu và trạng thái.
 * @returns Ô thẻ cùng các lựa chọn mẫu, không có nút Thêm riêng.
 */
export function ChipListInput({
  id,
  values,
  onChange,
  parseItem,
  sortItems,
  formatItem,
  presets,
  placeholder,
  emptyText,
  tooltip,
  tooltipLabel,
  disabled,
  maxLength,
  className,
}: {
  id?: string;
  values: readonly string[];
  onChange: (next: string[]) => void;
  parseItem?: (raw: string) => ChipItemParseResult;
  sortItems?: (items: string[]) => string[];
  formatItem?: (value: string) => string;
  presets?: readonly { value: string; label: string }[];
  placeholder?: string;
  emptyText?: string;
  tooltip?: ReactNode;
  tooltipLabel?: string;
  disabled?: boolean;
  maxLength?: number;
  className?: string;
}) {
  const t = useTranslations("common.chipListInput");
  const togglePreset = (presetValue: string) => {
    const next = values.includes(presetValue)
      ? values.filter((item) => item !== presetValue)
      : [...values, presetValue];
    onChange(sortItems ? sortItems(next) : next);
  };

  return (
    <div className={cn("space-y-2.5", className)}>
      <TagsInput
        id={id}
        value={values}
        onChange={onChange}
        parseItem={parseItem}
        sortItems={sortItems}
        formatItem={formatItem}
        maxLength={maxLength}
        placeholder={placeholder ?? t("placeholder")}
        disabled={disabled}
        tooltip={tooltip ?? t("tooltip")}
        tooltipLabel={tooltipLabel ?? t("tooltipLabel")}
      />
      {presets?.length ? (
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:items-center">
          {presets.map((preset) => (
            <Button
              key={preset.value}
              type="button"
              size="sm"
              variant={values.includes(preset.value) ? "secondary" : "outline"}
              aria-pressed={values.includes(preset.value)}
              disabled={disabled}
              onClick={() => togglePreset(preset.value)}
              className="h-10 rounded-xl px-2.5 text-xs"
            >
              {preset.label}
            </Button>
          ))}
        </div>
      ) : null}
      {!values.length && emptyText ? (
        <p className="text-muted-foreground text-xs">{emptyText}</p>
      ) : null}
    </div>
  );
}
