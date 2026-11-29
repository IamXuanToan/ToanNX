"use client";

import { useQuery } from "@tanstack/react-query";

import { workspaceKeys } from "../constants/query-keys";
import { calendarConversionService } from "../services/calendar-conversion.service";
import type { CalendarConversionInput } from "../types/calendar-conversion.types";

/** Query riêng cho từng ngày nguồn để kết quả cũ không ghi đè ngày vừa nhập. */
export function useCalendarConversion(params: CalendarConversionInput, enabled: boolean) {
  return useQuery({
    queryKey: workspaceKeys.calendarConvertDate(params),
    queryFn: ({ signal }) => calendarConversionService.convert(params, signal),
    enabled,
    retry: false,
    staleTime: Infinity,
  });
}
