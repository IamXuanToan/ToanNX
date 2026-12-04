"use client";

import { useTranslations } from "next-intl";

import { SelectField } from "@/shares/components/common/select-field";

/**
 * Hiển thị lựa chọn tổng quan số liệu từ dữ liệu và callback được cung cấp.
 *
 * @param props - Năm đang chọn, các năm, đổi năm.
 * @param props.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param props.years - Các năm được phép chọn trong control.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @returns Ô chọn năm.
 */
export function YearSelect({
  value,
  years,
  onChange,
}: {
  value: number;
  years: number[];
  onChange: (year: number) => void;
}) {
  const t = useTranslations("finance.report");
  return (
    <SelectField
      className="w-32"
      aria-label={t("year")}
      options={years.map((year) => ({ value: String(year), label: String(year) }))}
      value={String(value)}
      onValueChange={(year) => onChange(Number(year))}
    />
  );
}
