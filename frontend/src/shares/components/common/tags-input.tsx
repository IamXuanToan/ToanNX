"use client";

import { cn } from "cn";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useRef, type ReactNode } from "react";

import { Button } from "@/shares/components/ui/button";
import { Input } from "@/shares/components/ui/input";

import { InlineHelpTooltip } from "./inline-help-tooltip";
import { type ChipItemParseResult, useChipListInput } from "./hooks/use-chip-list-input";

/**
 * Ô nhập nhiều thẻ (nhãn, email người nhận…): thẻ nằm trong cùng khung với ô gõ; Enter hoặc `,`
 * để thêm, dán danh sách nhiều dòng/có dấu phẩy để thêm hàng loạt, Backspace khi ô trống để xoá thẻ
 * cuối, bỏ trùng, kèm biểu tượng chấm than Tooltip giải thích phím Enter. Điều khiển (controlled).
 *
 * Thuộc tính `props["aria-label"]`: Nhãn trợ năng của phần tử khi nội dung trực quan chưa đủ mô tả.
 *
 * @param props - Danh sách thẻ, callback, placeholder, hướng dẫn và trạng thái.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.placeholder - Nội dung gợi ý khi control chưa có giá trị.
 * @param props.tooltip - Dữ liệu chú giải được cung cấp cho phần hiển thị.
 * @param props.tooltipLabel - Nội dung chú giải của thao tác.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.invalid - Thông báo i18n khi giá trị không hợp lệ.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.parseItem - Callback `parseItem` của caller; tham số và kiểu kết quả theo hợp đồng đã khai báo.
 * @param props.sortItems - Callback `sortItems` của caller; tham số và kiểu kết quả theo hợp đồng đã khai báo.
 * @param props.formatItem - Callback `formatItem` của caller; tham số và kiểu kết quả theo hợp đồng đã khai báo.
 * @param props.maxLength - Số ký tự tối đa control cho phép nhập.
 * @returns Ô nhập thẻ.
 */
export function TagsInput({
  id,
  value,
  onChange,
  placeholder,
  tooltip,
  tooltipLabel,
  disabled,
  invalid,
  className,
  parseItem,
  sortItems,
  formatItem,
  maxLength,
  "aria-label": ariaLabel,
}: {
  id?: string;
  value: readonly string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  tooltip?: ReactNode;
  tooltipLabel?: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  parseItem?: (raw: string) => ChipItemParseResult;
  sortItems?: (items: string[]) => string[];
  formatItem?: (value: string) => string;
  maxLength?: number;
  "aria-label"?: string;
}) {
  const t = useTranslations("common.tagsInput");
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const state = useChipListInput({
    values: value,
    onChange,
    parseItem,
    sortItems,
  });
  const { draft, setDraft, removeItem, handleKeyDown, handlePaste, addDraft } = state;

  return (
    <div className="space-y-2">
      <div
        data-slot="tag-input"
        aria-invalid={invalid || Boolean(state.error) || undefined}
        className={cn(
          "border-input bg-card focus-within:border-ring focus-within:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30 flex min-h-10 w-full items-center gap-1.5 rounded-xl border px-2 py-1 focus-within:ring-3",
          disabled && "opacity-50",
          className,
        )}
      >
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {value.map((tag) => (
            <span
              key={tag}
              className="bg-secondary text-secondary-foreground inline-flex min-h-7 max-w-full items-center gap-1 rounded-lg py-0.5 pr-1 pl-2.5 text-sm"
            >
              <span className="min-w-0 wrap-anywhere">{formatItem ? formatItem(tag) : tag}</span>
              {!disabled ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("remove", { tag: formatItem ? formatItem(tag) : tag })}
                  className="hover:bg-foreground/10 size-6 rounded-md p-0"
                  onClick={() => {
                    removeItem(tag);
                    inputRef.current?.focus();
                  }}
                >
                  <X className="size-3.5" aria-hidden />
                </Button>
              ) : null}
            </span>
          ))}
          <Input
            ref={inputRef}
            id={id}
            value={draft}
            disabled={disabled}
            aria-label={ariaLabel ?? (id ? undefined : (placeholder ?? t("placeholder")))}
            placeholder={value.length ? undefined : (placeholder ?? t("placeholder"))}
            maxLength={maxLength}
            aria-invalid={invalid || Boolean(state.error) || undefined}
            aria-describedby={state.error ? errorId : undefined}
            className="placeholder:text-muted-foreground h-7 min-w-12 flex-1 rounded-none border-0 bg-transparent px-1 text-sm shadow-none ring-0 focus-visible:ring-0 disabled:bg-transparent"
            onChange={(event) =>
              setDraft(event.target.value, (event.nativeEvent as InputEvent).isComposing)
            }
            onCompositionEnd={(event) => setDraft(event.currentTarget.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onBlur={addDraft}
          />
        </div>
        <div className="flex shrink-0 items-center pr-0.5">
          <InlineHelpTooltip
            content={tooltip ?? t("hint")}
            label={tooltipLabel ?? t("hintLabel")}
          />
        </div>
      </div>
      {state.error ? (
        <p id={errorId} role="alert" className="text-destructive text-xs">
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
