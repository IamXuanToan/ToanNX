"use client";

import { useTranslations } from "next-intl";

import { SelectField } from "./select-field";

/**
 * Chọn ngày trong tháng từ danh sách cố định, dùng cho cả lịch âm và lịch dương.
 *
 * @param props - Giá trị, giới hạn ngày của lịch, callback và trạng thái form.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.maxDay - Ngày lớn nhất được phép chọn trong tháng hiện tại. Mặc định `31`.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.invalid - Thông báo i18n khi giá trị không hợp lệ.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.onClear - Callback cho tương tác `onClear`, do component cha cung cấp.
 * @param props.emptyLabel - Nhãn của lựa chọn rỗng hoặc chưa chọn.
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
