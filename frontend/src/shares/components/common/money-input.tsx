"use client";

import { cn } from "cn";
import type { ComponentProps } from "react";
import { NumericFormat } from "react-number-format";

import { Input } from "@/shares/components/ui/input";
import { CURRENCY_CODES, DEFAULT_CURRENCY, type MoneyCurrency } from "@/shares/constants/currency";
import { formatDisplayMoney } from "@/shares/lib/number-format";

/** Props tiền tệ: giá trị thô, không chứa dấu phân cách hoặc ký hiệu tiền. */
export type MoneyInputProps = Omit<
  ComponentProps<typeof Input>,
  "type" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step"
> & {
  value?: number | string | null;
  onChange?: (value: number | "") => void;
  currency?: MoneyCurrency;
  viewMode?: boolean;
};

/**
 * Ô nhập tiền dùng thư viện xử lý caret, paste và phần lẻ: VND nguyên, USD hai số lẻ.
 *
 * @param props - Dữ liệu và callback của component, gồm `value`, `onChange`, `currency` =
 * DEFAULT_CURRENCY, `viewMode`, `className`, `ref`, `props`.
 * @param props.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.currency - Tiền tệ dùng khi kiểm tra hoặc định dạng số tiền. Mặc định `DEFAULT_CURRENCY`.
 * @param props.viewMode - Cờ chỉ xem dữ liệu trong giao diện biểu mẫu.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.ref - Ref chuyển tiếp tới instance của control; khi unmount, React đặt ref.current về null hoặc gọi callback ref với null.
 * @returns Cây React hiển thị `money-input` theo dữ liệu và trạng thái hiện tại.
 */
export function MoneyInput({
  value,
  onChange,
  currency = DEFAULT_CURRENCY,
  viewMode,
  className,
  ref,
  ...props
}: MoneyInputProps) {
  if (viewMode) {
    return (
      <div
        className={cn(
          "bg-muted/40 flex h-10 items-center rounded-xl border px-3 text-sm tabular-nums",
          className,
        )}
      >
        {value === null || value === undefined || value === ""
          ? "—"
          : formatDisplayMoney(value, { currency })}
      </div>
    );
  }
  return (
    <NumericFormat
      {...props}
      getInputRef={ref}
      customInput={Input}
      type="text"
      inputMode={currency === CURRENCY_CODES.VND ? "numeric" : "decimal"}
      value={value ?? ""}
      valueIsNumericString
      thousandSeparator={currency === CURRENCY_CODES.VND ? "." : ","}
      decimalSeparator={currency === CURRENCY_CODES.VND ? "," : "."}
      decimalScale={currency === CURRENCY_CODES.VND ? 0 : 2}
      allowNegative={false}
      suffix={` ${currency}`}
      className={cn("tabular-nums", className)}
      onValueChange={(values, source) => {
        if (source.source === "event") onChange?.(values.floatValue ?? "");
      }}
    />
  );
}
