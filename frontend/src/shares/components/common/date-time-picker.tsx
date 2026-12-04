"use client";

import { getSystemCalendarDate } from "@/shares/lib/system-date";

import { cn } from "cn";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/shares/components/ui/button";
import {
  formatDateTimeLocal,
  formatTimeString,
  mergeDateAndTime,
  MINUTE_OPTIONS,
  parseDateTimeLocal,
  parseIsoDate,
  parseTimeString,
  snapMinuteToStep,
  toInputDate,
} from "@/shares/lib/date-time-input";

import { DatePicker } from "./date-picker";
import { TimePickerPopover } from "./time-picker-popover";

/**
 * Chọn ngày + giờ gọn gàng trong **một khung viền duy nhất** (`h-10`, ôm sát nội dung).
 * Hỗ trợ hai chế độ:
 * - Gộp: `value` + `onChange` (chuỗi `yyyy-MM-ddTHH:mm`).
 * - Tách (giờ tuỳ chọn): `dateValue` + `timeValue` + `onDateChange` + `onTimeChange` (VD: Nhắc việc).
 * Chưa chọn ngày thì khoá phần giờ.
 *
 * @param props - Giá trị, callback, giới hạn ngày, bước phút và trạng thái.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.dateValue - Phần ngày hiện tại theo contract chuỗi của control.
 * @param props.timeValue - Phần giờ hiện tại theo contract chuỗi của control.
 * @param props.onDateChange - Callback cho tương tác `onDateChange`, do component cha cung cấp.
 * @param props.onTimeChange - Callback cho tương tác `onTimeChange`, do component cha cung cấp.
 * @param props.dateRequired - Cờ bắt buộc có ngày khi sử dụng control ngày giờ. Mặc định `false`.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.clearable - Cờ cho phép xóa lựa chọn hiện tại. Mặc định `true`.
 * @param props.fromDate - Ngày bắt đầu của khoảng được chọn.
 * @param props.toDate - Ngày kết thúc của khoảng được chọn.
 * @param props.minuteStep - Bước phút dùng tạo các lựa chọn thời gian. Mặc định `1`.
 * @param props.invalid - Thông báo i18n khi giá trị không hợp lệ.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng.
 * @returns Ô chọn ngày giờ gọn trong một field.
 */
export function DateTimePicker({
  id,
  value,
  onChange,
  dateValue,
  timeValue,
  onDateChange,
  onTimeChange,
  dateRequired = false,
  disabled,
  clearable = true,
  fromDate,
  toDate,
  minuteStep = 1,
  invalid,
  className,
}: {
  id?: string;
  value?: string | null;
  onChange?: (value: string) => void;
  dateValue?: string | null;
  timeValue?: string | null;
  onDateChange?: (date: string) => void;
  onTimeChange?: (time: string) => void;
  dateRequired?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  fromDate?: Date;
  toDate?: Date;
  minuteStep?: number;
  invalid?: boolean;
  className?: string;
}) {
  const t = useTranslations("common.dateTimePicker");
  const isSplit = Boolean(onDateChange || onTimeChange);

  const combinedDate = parseDateTimeLocal(value);
  const splitTime = parseTimeString(timeValue);

  const activeDate = isSplit ? toInputDate(dateValue) : toInputDate(value);
  const hour = isSplit ? (splitTime?.hour ?? 0) : (combinedDate?.getHours() ?? 0);
  const minute = isSplit ? (splitTime?.minute ?? 0) : (combinedDate?.getMinutes() ?? 0);
  const hasTime = isSplit ? Boolean(splitTime) : Boolean(combinedDate);

  /**
   * Ghép phần ngày và giờ hiện tại thành giá trị datetime mới.
   *
   * @param date - Ngày hoặc mốc thời gian cần xử lý.
   * @param nextHour - Giờ mới cần ghép vào giá trị ngày giờ.
   * @param nextMinute - Phút mới cần ghép vào giá trị ngày giờ.
   */
  const updateCombined = (date: Date, nextHour: number, nextMinute: number) =>
    onChange?.(formatDateTimeLocal(mergeDateAndTime(date, nextHour, nextMinute)));
  /**
   * Chọn mốc ngày cơ sở để ghép giá trị ngày và giờ.
   *
   * @returns Date cơ sở: ưu tiên combinedDate, sau đó activeDate parse được, cuối cùng thời điểm hiện tại.
   */
  const combinedBase = () => combinedDate ?? parseIsoDate(activeDate) ?? getSystemCalendarDate();

  /**
   * Cập nhật phần ngày và ghép lại giá trị ngày giờ.
   *
   * @param next - Giá trị kế tiếp cần áp dụng vào trạng thái hiện tại.
   */
  const handleDateChange = (next: string) => {
    if (isSplit) {
      onDateChange?.(next);
      return;
    }
    if (next) updateCombined(parseIsoDate(next) ?? getSystemCalendarDate(), hour, minute);
    else onChange?.("");
  };

  /**
   * Cập nhật phần giờ và ghép lại giá trị ngày giờ.
   *
   * @param nextHour - Giờ mới cần ghép vào giá trị ngày giờ.
   */
  const handleHourChange = (nextHour: number) => {
    const snappedMinute = snapMinuteToStep(minute, minuteStep);
    if (isSplit) {
      onTimeChange?.(formatTimeString(nextHour, snappedMinute));
      return;
    }
    updateCombined(combinedBase(), nextHour, snappedMinute);
  };

  /**
   * Cập nhật phần phút và ghép lại giá trị ngày giờ.
   *
   * @param nextMinute - Phút mới cần ghép vào giá trị ngày giờ.
   */
  const handleMinuteChange = (nextMinute: number) => {
    const snapped = snapMinuteToStep(nextMinute, minuteStep);
    if (isSplit) {
      onTimeChange?.(formatTimeString(hour, snapped));
      return;
    }
    updateCombined(combinedBase(), hour, snapped);
  };

  /**
   * Xóa phần giờ được chọn theo contract của control ngày giờ.
   */
  const handleClearTime = () => {
    if (isSplit) {
      onTimeChange?.("");
      return;
    }
    onChange?.("");
  };

  /**
   * Xóa giá trị control theo thao tác người dùng.
   */
  const handleClearButton = () => {
    if (isSplit && dateRequired) {
      onTimeChange?.("");
      return;
    }
    if (isSplit) {
      onDateChange?.("");
      onTimeChange?.("");
      return;
    }
    onChange?.("");
  };

  const showClearButton = Boolean(
    clearable && !disabled && (isSplit && dateRequired ? hasTime : activeDate || hasTime),
  );

  return (
    <div
      className={cn(
        "border-input bg-card dark:bg-input/30 focus-within:border-ring focus-within:ring-ring/50 inline-flex h-10 w-fit max-w-full flex-nowrap items-center overflow-hidden rounded-xl border text-sm transition-colors focus-within:ring-3",
        invalid && "border-destructive ring-destructive/20 dark:ring-destructive/40 ring-3",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
    >
      <DatePicker
        id={id}
        inline
        value={activeDate}
        disabled={disabled}
        clearable={false}
        invalid={invalid}
        fromDate={fromDate}
        toDate={toDate}
        onChange={handleDateChange}
      />
      <span aria-hidden className="bg-border h-5 w-px shrink-0" />
      <TimePickerPopover
        inline
        hour={hour}
        minute={minute}
        hasValue={hasTime}
        clearable={clearable}
        placeholder={t("timePlaceholder")}
        minuteOptions={MINUTE_OPTIONS.filter((item) => item % minuteStep === 0)}
        disabled={disabled || !activeDate}
        onHourChange={handleHourChange}
        onMinuteChange={handleMinuteChange}
        onClear={handleClearTime}
      />
      {showClearButton ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={dateRequired ? t("clearTime") : t("clear")}
          onClick={handleClearButton}
          className="text-muted-foreground hover:text-foreground h-full w-8 shrink-0 rounded-none border-l"
        >
          <X className="size-3.5" />
        </Button>
      ) : null}
    </div>
  );
}
