"use client";
import { useId, type ReactNode } from "react";
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
  type ControllerRenderProps,
} from "react-hook-form";
import { AlertCircle } from "lucide-react";
import { Field, FieldLabel, FieldDescription, FieldError } from "@/shares/components/ui/field";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shares/components/ui/tooltip";

/** Contract field RHF, nhãn/mô tả/lỗi và callback nhận props của control. */
type Props<T extends FieldValues, TName extends FieldPath<T>> = {
  control: Control<T>;
  name: TName;
  label: ReactNode;
  description?: ReactNode;
  /** Gợi ý dạng tooltip dấu chấm than cạnh nhãn trường, chỉ hiện khi hover. */
  tooltip?: ReactNode;
  /** Trường bắt buộc: nhãn có dấu `*` đỏ, control có `aria-required`. */
  required?: boolean;
  children: (
    field: ControllerRenderProps<T, TName> & {
      id: string;
      "aria-invalid": boolean;
      "aria-required"?: boolean;
      "aria-describedby"?: string;
    },
  ) => ReactNode;
};
/**
 * Nối label, mô tả và lỗi RHF với mọi common input bằng id truy cập được. Trường bắt buộc truyền
 * `required`: nhãn có dấu `*` màu đỏ (chuẩn duy nhất để đánh dấu bắt buộc, không ghi "không bắt buộc").
 *
 * @param props - Control/tên field, nhãn, trạng thái bắt buộc và callback render control.
 * @param props.control - Đối tượng React Hook Form dùng kết nối giá trị và lỗi trường.
 * @param props.name - Tên trường hoặc phần tử dữ liệu cần đối chiếu.
 * @param props.label - Nhãn hiển thị của trường hoặc thao tác.
 * @param props.description - Giá trị giới thiệu / Tóm tắt của phần giao diện hiện tại.
 * @param props.tooltip - Gợi ý dạng tooltip dấu chấm than cạnh nhãn trường, chỉ hiện khi hover.
 * @param props.required - Trường bắt buộc: nhãn có dấu `*` đỏ, control có `aria-required`.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @returns Field có label, mô tả hoặc lỗi và các thuộc tính ARIA cho control con.
 */
export function FormField<T extends FieldValues, TName extends FieldPath<T>>({
  control,
  name,
  label,
  description,
  tooltip,
  required,
  children,
}: Props<T, TName>) {
  const id = useId();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          {/* Dấu * đứng ngoài <label> để tên truy cập của ô vẫn đúng là nhãn (đọc "bắt buộc" qua aria-required). */}
          <div className="flex items-center gap-1.5">
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            {required ? (
              <span aria-hidden className="text-destructive text-sm leading-none font-medium">
                *
              </span>
            ) : null}
            {tooltip ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span
                    tabIndex={0}
                    role="button"
                    className="text-muted-foreground/70 hover:text-foreground focus-visible:ring-ring inline-flex cursor-help items-center justify-center rounded-full transition-colors focus-visible:ring-1 focus-visible:outline-none"
                    aria-label={typeof tooltip === "string" ? tooltip : undefined}
                  >
                    <AlertCircle className="size-3.5" aria-hidden />
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs text-xs">
                  {tooltip}
                </TooltipContent>
              </Tooltip>
            ) : null}
          </div>
          {children({
            ...field,
            id,
            "aria-invalid": fieldState.invalid,
            "aria-required": required || undefined,
            "aria-describedby":
              [
                description && !fieldState.error ? id + "-description" : "",
                fieldState.error ? id + "-error" : "",
              ]
                .filter(Boolean)
                .join(" ") || undefined,
          })}
          {/* Dưới ô chỉ một dòng: có lỗi thì lỗi thế chỗ gợi ý. */}
          {description && !fieldState.error ? (
            <FieldDescription id={id + "-description"}>{description}</FieldDescription>
          ) : null}
          <FieldError id={id + "-error"} errors={[fieldState.error]} />
        </Field>
      )}
    />
  );
}
