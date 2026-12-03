"use client";

import { useTranslations } from "next-intl";

import { SelectField } from "./select-field";

const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

/**
 * Chuẩn hoá giá trị tháng (1–12).
 *
 * @param value - Giá trị bất kỳ.
 * @returns Tháng dạng chuỗi, hoặc `undefined` khi không hợp lệ.
 */
function normalizeMonthValue(value: unknown): string | undefined {
  const month = Number(value);
  return Number.isInteger(month) && month >= 1 && month <= 12 ? String(month) : undefined;
}

/**
 * Chọn tháng chuẩn: lớp mỏng trên `SelectField`, nhãn tháng
 * theo ngôn ngữ. Giá trị là số 1–12. Điều khiển (controlled).
 *
 * @param props - Giá trị, callback và trạng thái.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.invalid - Thông báo i18n khi giá trị không hợp lệ.
 * @param props.placeholder - Nội dung gợi ý khi control chưa có giá trị.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Ô chọn tháng.
 */
export function MonthSelect({
  id,
  value,
  onChange,
  disabled,
  invalid,
  placeholder,
  className,
}: {
  id?: string;
  value?: unknown;
  onChange: (value: number) => void;
  disabled?: boolean;
  invalid?: boolean;
  placeholder?: string;
  className?: string;
}) {
  const t = useTranslations("common.monthSelect");
  return (
    <SelectField
      id={id}
      value={normalizeMonthValue(value)}
      onValueChange={(next) => onChange(Number(next))}
      options={MONTHS.map((month) => ({ value: String(month), label: t("month", { month }) }))}
      disabled={disabled}
      invalid={invalid}
      placeholder={placeholder ?? t("placeholder")}
      className={className}
    />
  );
}
