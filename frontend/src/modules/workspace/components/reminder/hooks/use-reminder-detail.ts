"use client";

import { useReminder } from "../../../hooks/use-reminder";

/**
 * Điều phối dữ liệu và các tương tác của giao diện nhắc việc.
 *
 * @param id - Khóa chính bản ghi cần thao tác.
 * @returns Query chi tiết Nhắc việc.
 */
export function useReminderDetail(id: string) {
  const query = useReminder(id);
  return { query };
}
