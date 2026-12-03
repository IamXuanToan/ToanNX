"use client";

import { getSystemCalendarDate } from "@/shares/lib/system-date";

import { cn } from "cn";
import { format } from "date-fns";
import { CalendarIcon, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { KeyboardEvent } from "react";

import { Button } from "@/shares/components/ui/button";
import { Calendar } from "@/shares/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shares/components/ui/popover";
import { getDateDisplayFormat, getDateFnsLocale } from "@/shares/lib/date-fns-locale";

import { FORM_CONTROL_TRIGGER_CLASS } from "./form-control.styles";
import { useDatePicker } from "./hooks/use-date-picker";

/** Props của `DatePicker`. */
export type DatePickerProps = {
  id?: string;
  /** Ngày ISO `yyyy-MM-dd`, rỗng = chưa chọn. */
  value?: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  clearable?: boolean;
  invalid?: boolean;
  inline?: boolean;
  className?: string;
  fromDate?: Date;
  toDate?: Date;
};

/**
 * Chọn ngày chuẩn: nút cao 40px hiển thị ngày theo ngôn ngữ
 * (`dd/MM/yyyy` ở vi), lịch có dropdown tháng/năm, nút "Hôm nay" và "Xoá". Hỗ trợ `inline`
 * khi ghép chung bên trong `DateTimePicker` để tránh lặp khung viền.
 *
 * @param props - Xem `DatePickerProps`.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.value - Ngày ISO `yyyy-MM-dd`, rỗng = chưa chọn.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.placeholder - Nội dung gợi ý khi control chưa có giá trị.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.clearable - Cờ cho phép xóa lựa chọn hiện tại. Mặc định `true`.
 * @param props.invalid - Thông báo i18n khi giá trị không hợp lệ.
 * @param props.inline - Cờ hiển thị control cùng dòng thay vì tách khối. Mặc định `false`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @param props.fromDate - Ngày bắt đầu của khoảng được chọn.
 * @param props.toDate - Ngày kết thúc của khoảng được chọn.
 * @returns Ô chọn ngày.
 */
export function DatePicker({
  id,
  value,
  onChange,
  placeholder,
  disabled,
  clearable = true,
  invalid,
  inline = false,
  className,
  fromDate,
  toDate,
}: DatePickerProps) {
  const t = useTranslations("common.datePicker");
  const locale = useLocale();
  const dateFnsLocale = getDateFnsLocale(locale);
  const { open, setOpen, calendarId, selected, year, select, clear } = useDatePicker({
    value,
    onChange,
  });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant={inline ? "ghost" : "outline"}
          role="combobox"
          aria-haspopup="dialog"
          aria-controls={calendarId}
          disabled={disabled}
          aria-expanded={open}
          aria-invalid={invalid || undefined}
          className={cn(
            inline
              ? "hover:bg-muted/50 h-full gap-2 rounded-none px-3 text-left text-sm font-normal focus-visible:ring-0"
              : FORM_CONTROL_TRIGGER_CLASS,
            className,
          )}
        >
          <CalendarIcon className="text-muted-foreground size-4 shrink-0" aria-hidden />
          <span
            className={cn(
              inline ? "whitespace-nowrap" : "min-w-0 flex-1 truncate",
              !selected && "text-muted-foreground",
            )}
          >
            {selected
              ? format(selected, getDateDisplayFormat(locale), { locale: dateFnsLocale })
              : (placeholder ?? t("placeholder"))}
          </span>
          {!inline && clearable && value && !disabled ? (
            <span
              role="button"
              tabIndex={0}
              aria-label={t("clear")}
              className="text-muted-foreground hover:text-foreground shrink-0 rounded-md"
              onClick={clear}
              onKeyDown={(event: KeyboardEvent) => {
                if (event.key === "Enter" || event.key === " ") clear(event);
              }}
            >
              <X className="size-4" />
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        id={calendarId}
        className="w-auto gap-0 overflow-hidden rounded-xl p-0"
        align="start"
      >
        <Calendar
          mode="single"
          captionLayout="dropdown"
          selected={selected}
          defaultMonth={selected ?? getSystemCalendarDate()}
          startMonth={fromDate ?? new Date(year - 100, 0)}
          endMonth={toDate ?? new Date(year + 10, 11)}
          locale={dateFnsLocale}
          disabled={[
            ...(fromDate ? [{ before: fromDate }] : []),
            ...(toDate ? [{ after: toDate }] : []),
          ]}
          onSelect={select}
        />
        <div className="flex items-center justify-between gap-2 border-t px-3 py-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs font-medium"
            onClick={() => select(getSystemCalendarDate())}
          >
            {t("today")}
          </Button>
          {clearable ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground text-xs font-medium"
              disabled={!value}
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
            >
              {t("clear")}
            </Button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}
