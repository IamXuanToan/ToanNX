import { apiClient } from "@/shares/lib/api/api-client";

import { WORKSPACE_API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  CalendarConversion,
  CalendarConversionInput,
} from "../types/calendar-conversion.types";

/** Chuyển ngày âm/dương qua cùng bộ tính dùng khi lưu nhắc việc. */
export const calendarConversionService = {
  async convert(
    params: CalendarConversionInput,
    signal?: AbortSignal,
  ): Promise<CalendarConversion> {
    const response = await apiClient.get<CalendarConversion>(
      WORKSPACE_API_ENDPOINTS.calendarConvertDate,
      { query: { ...params }, signal },
    );
    return response.data;
  },
};
