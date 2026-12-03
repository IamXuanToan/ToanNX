"use client";

import { cn } from "cn";
import { type ReactNode, useId } from "react";

import {
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/shares/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/shares/components/ui/radio-group";

/** Một lựa chọn của `RadioGroupField`. */
export type RadioOption = {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
};

/**
 * Nhóm lựa chọn một-trong-nhiều dạng thẻ (2–5 lựa chọn cần mô tả). Lựa chọn ngắn, nhiều hơn 5
 * thì dùng `SelectField`. Thẻ đang chọn viền + nền màu nhấn nhạt.
 *
 * @param props - Tiêu đề nhóm, lựa chọn, giá trị và callback.
 * @param props.name - Tên trường hoặc phần tử dữ liệu cần đối chiếu.
 * @param props.legend - Nội dung chú giải nhóm trường hoặc biểu đồ.
 * @param props.description - Giá trị giới thiệu / Tóm tắt của phần giao diện hiện tại.
 * @param props.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.options - Cấu hình tùy chọn cho thao tác hoặc hook.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.groupClassName - Các class bổ sung cho phần `group` của giao diện.
 * @returns Nhóm radio.
 */
export function RadioGroupField({
  name,
  legend,
  description,
  value,
  onChange,
  options,
  disabled,
  className,
  groupClassName,
}: {
  name?: string;
  legend?: ReactNode;
  description?: ReactNode;
  value?: string | null;
  onChange: (value: string) => void;
  options: RadioOption[];
  disabled?: boolean;
  className?: string;
  groupClassName?: string;
}) {
  const groupId = useId();
  return (
    <FieldSet className={cn("gap-3", className)}>
      {legend ? <FieldLegend variant="label">{legend}</FieldLegend> : null}
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      <RadioGroup
        name={name}
        value={value ?? undefined}
        onValueChange={onChange}
        disabled={disabled}
        className={cn("gap-2", groupClassName)}
      >
        {options.map((option) => {
          const itemId = `${groupId}-${option.value}`;
          return (
            <FieldLabel
              key={option.value}
              htmlFor={itemId}
              className={cn(
                "hover:bg-surface-hover flex w-full cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors",
                "has-data-checked:border-primary/40 has-data-checked:bg-primary-light",
                (disabled || option.disabled) && "cursor-not-allowed opacity-50",
              )}
            >
              <RadioGroupItem
                value={option.value}
                id={itemId}
                disabled={option.disabled}
                className="mt-0.5"
              />
              <FieldContent>
                <FieldTitle>{option.label}</FieldTitle>
                {option.description ? (
                  <FieldDescription>{option.description}</FieldDescription>
                ) : null}
              </FieldContent>
            </FieldLabel>
          );
        })}
      </RadioGroup>
    </FieldSet>
  );
}
