"use client";

import { getSystemCalendarDate } from "@/shares/lib/system-date";

import { useTranslations } from "next-intl";

import { DEFAULT_TIMEZONE } from "@/shares/constants/locale";

import { SelectField } from "./select-field";

/**
 * Chọn năm trong phạm vi của nghiệp vụ, có tìm kiếm và trả về giá trị số.
 *
 * @param props - Dữ liệu và callback của component, gồm `id`, `value`, `onChange`, `minYear`, `maxYear`,
 * `disabled`, `invalid`, `className`.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.minYear - Năm nhỏ nhất được phép chọn trong lịch.
 * @param props.maxYear - Năm lớn nhất được phép chọn trong lịch.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.invalid - Thông báo i18n khi giá trị không hợp lệ.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Cây React hiển thị `year-select` theo dữ liệu và trạng thái hiện tại.
 */
export function YearSelect({
  id,
  value,
  onChange,
  minYear,
  maxYear,
  disabled,
  invalid,
  className,
}: {
  id?: string;
  value?: unknown;
  onChange: (value: number) => void;
  minYear: number;
  maxYear: number;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
}) {
  const t = useTranslations("common.yearSelect");
  const year = Number(value);
  const currentYear = Number(
    new Intl.DateTimeFormat("en", { year: "numeric", timeZone: DEFAULT_TIMEZONE }).format(
      getSystemCalendarDate(),
    ),
  );
  const years = Array.from(
    { length: Math.max(0, maxYear - minYear + 1) },
    (_, index) => minYear + index,
  );
  const suggestedYears = years.includes(currentYear)
    ? [currentYear, ...years.filter((item) => item !== currentYear)]
    : years;
  return (
    <SelectField
      id={id}
      value={
        Number.isInteger(year) && year >= minYear && year <= maxYear ? String(year) : undefined
      }
      onValueChange={(next) => onChange(Number(next))}
      options={suggestedYears.map((item) => ({
        value: String(item),
        label: String(item),
        description: item === currentYear ? t("currentYear") : undefined,
      }))}
      placeholder={t("placeholder")}
      disabled={disabled}
      invalid={invalid}
      className={className}
    />
  );
}
