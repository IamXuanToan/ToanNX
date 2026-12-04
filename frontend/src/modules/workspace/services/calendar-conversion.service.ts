import { apiClient } from "@/shares/lib/api/api-client";

import { WORKSPACE_API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  CalendarConversion,
  CalendarConversionInput,
} from "../types/calendar-conversion.types";

/** Chuyển ngày âm/dương qua cùng bộ tính dùng khi lưu nhắc việc. */
export const calendarConversionService = {
  /**
   * Thực hiện thao tác `convert` trên API lịch vạn niên, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param params - Tham số route Next.js, được phân giải trước khi dựng View.
   * @param signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
   * @returns Promise chứa ngày dương cùng các thành phần ngày âm và cờ tháng nhuận sau khi chuyển đổi.
   */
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
