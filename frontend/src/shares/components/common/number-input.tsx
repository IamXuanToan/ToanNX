"use client";
import { cn } from "cn";
import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";
import { NumericFormat } from "react-number-format";
import { Input } from "@/shares/components/ui/input";
/** Props Input chuẩn cùng giới hạn, bước và callback số/chuỗi không mất phần thập phân. */
export type NumberInputProps = Omit<
  ComponentProps<typeof Input>,
  "type" | "value" | "defaultValue" | "onChange" | "inputMode" | "min" | "max" | "step"
> & {
  value?: number | string | null;
  onChange?: (value: number | "") => void;
  /** Giữ nguyên chuỗi thập phân cho tiền/tỷ giá, không chuyển qua float. */
  onStringChange?: (value: string) => void;
  min?: number;
  max?: number;
  step?: number;
  integer?: boolean;
};
/**
 * Input số dùng định dạng Việt Nam, giữ caret/paste; min/max áp lúc blur, schema vẫn kiểm dữ liệu.
 *
 * @param props - Props Input, giá trị, callback số/chuỗi, giới hạn khi blur và bước phím mũi tên (mặc định 1).
 * @param props.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.onStringChange - Giữ nguyên chuỗi thập phân cho tiền/tỷ giá, không chuyển qua float.
 * @param props.min - Giới hạn nhỏ nhất được chấp nhận.
 * @param props.max - Giới hạn lớn nhất được chấp nhận.
 * @param props.step - Bước thay đổi giá trị của control số. Mặc định `1`.
 * @param props.integer - Cờ chỉ cho phép giá trị nguyên. Mặc định `false`.
 * @param props.placeholder - Nội dung gợi ý khi control chưa có giá trị.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.ref - Ref chuyển tiếp tới instance của control; khi unmount, React đặt ref.current về null hoặc gọi callback ref với null.
 * @param props.onBlur - Callback: chuyển tiếp trạng thái mất focus của editor cho biểu mẫu.
 * @param props.onKeyDown - Callback cho tương tác `onKeyDown`, do component cha cung cấp.
 * @returns Input định dạng số; onStringChange được ưu tiên để giữ chính xác chuỗi tiền/tỷ giá.
 */
export function NumberInput({
  value,
  onChange,
  onStringChange,
  min,
  max,
  step = 1,
  integer = false,
  placeholder,
  className,
  ref,
  onBlur,
  onKeyDown,
  ...props
}: NumberInputProps) {
  const t = useTranslations("common.numberInput");
  return (
    <NumericFormat
      {...props}
      getInputRef={ref}
      customInput={Input}
      type="text"
      inputMode={integer ? "numeric" : "decimal"}
      value={value ?? ""}
      valueIsNumericString
      thousandSeparator="."
      decimalSeparator=","
      decimalScale={integer ? 0 : undefined}
      allowNegative={min === undefined || min < 0}
      placeholder={placeholder ?? (integer ? t("placeholderInteger") : t("placeholder"))}
      className={cn("tabular-nums", className)}
      onValueChange={(values, source) => {
        if (source.source === "event") {
          if (onStringChange) onStringChange(values.value);
          else onChange?.(values.floatValue ?? "");
        }
      }}
      onBlur={(event) => {
        if (value !== null && value !== undefined && value !== "") {
          const number = Number(value);
          if (Number.isFinite(number)) {
            const next = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, number));
            if (next !== number) {
              if (onStringChange) onStringChange(String(next));
              else onChange?.(next);
            }
          }
        }
        onBlur?.(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (onStringChange) return;
        if (event.defaultPrevented || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
        event.preventDefault();
        const number = Number(value || 0) + (event.key === "ArrowUp" ? step : -step);
        onChange?.(Math.min(max ?? Infinity, Math.max(min ?? -Infinity, number)));
      }}
    />
  );
}
