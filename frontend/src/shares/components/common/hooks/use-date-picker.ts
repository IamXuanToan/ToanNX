"use client";

import { getSystemCalendarDate } from "@/shares/lib/system-date";

import { type SyntheticEvent, useId, useState } from "react";

import { formatIsoDate, parseIsoDate } from "@/shares/lib/date-time-input";

/**
 * Hook quản lý trạng thái popover, parse ngày ISO và các thao tác chọn/xóa ngày của DatePicker.
 *
 * @param options - Ngày ISO hiện tại và callback nhận ngày ISO mới hoặc chuỗi rỗng khi xóa.
 * @param options.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param options.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @returns Trạng thái mở, calendarId, đối tượng Date đã parse, năm hiện tại và các hàm handler.
 */
export function useDatePicker({
  value,
  onChange,
}: {
  value?: string | null;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const calendarId = useId();
  const selected = parseIsoDate(value);
  const year = getSystemCalendarDate().getFullYear();

  /**
   * Phát ngày theo múi giờ trình duyệt và đóng popover, không tự ghi dữ liệu API.
   *
   * @param date - Ngày được chọn; bỏ trống để xóa giá trị.
   */
  const select = (date?: Date) => {
    onChange(formatIsoDate(date));
    setOpen(false);
  };

  /**
   * Xóa ngày và chặn sự kiện để nút trigger không mở lại lịch hoặc gửi form.
   *
   * @param event - Sự kiện bấm chuột hoặc bàn phím ở nút Xóa.
   */
  const clear = (event: SyntheticEvent) => {
    event.preventDefault();
    event.stopPropagation();
    onChange("");
  };

  return {
    open,
    setOpen,
    calendarId,
    selected,
    year,
    select,
    clear,
  };
}
