"use client";

import { useTranslations } from "next-intl";

import { SelectField } from "./select-field";

/**
 * Chọn ngày trong tháng từ danh sách cố định, dùng cho cả lịch âm và lịch dương.
 * @param props - Giá trị, giới hạn ngày của lịch, callback và trạng thái form.
 * @returns Select ngày dùng chung, không cho nhập ngoài phạm vi.
 */
export function DaySelect({
  id,
  value,
  onChange,
  maxDay = 31,
  disabled,
  invalid,
  className,
  onClear,
  emptyLabel,
}: {
  id?: string;
  value?: unknown;
  onChange: (value: number) => void;
  maxDay?: 28 | 29 | 30 | 31;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  onClear?: () => void;
  emptyLabel?: string;
}) {
  const t = useTranslations("common.daySelect");
  const day = Number(value);
  return (
    <SelectField
      id={id}
      value={
        Number.isInteger(day) && day >= 1 && day <= maxDay
          ? String(day)
          : onClear
            ? "empty"
            : undefined
      }
      onValueChange={(next) => (next === "empty" ? onClear?.() : onChange(Number(next)))}
      options={[
        ...(onClear ? [{ value: "empty", label: emptyLabel ?? t("placeholder") }] : []),
        ...Array.from({ length: maxDay }, (_, index) => ({
          value: String(index + 1),
          label: String(index + 1),
        })),
      ]}
      placeholder={t("placeholder")}
      disabled={disabled}
      invalid={invalid}
      className={className}
    />
  );
}
