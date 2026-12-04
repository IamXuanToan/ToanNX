"use client";

import { useListQuery } from "@/shares/hooks/use-list-query";

import { workspaceKeys } from "../constants/query-keys";
import { reminderService } from "../services/reminder.service";
import type { ReminderFilters } from "../types/reminder.types";

/**
 * Quản lý truy vấn nhắc việc, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param filters - Điều kiện tìm kiếm, lọc, sắp xếp và phân trang của request.
 * @param options - Cấu hình tùy chọn cho thao tác hoặc hook. Mặc định `{}`.
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Danh sách Nhắc việc cá nhân.
 */
export function useReminders(filters: ReminderFilters, options: { enabled?: boolean } = {}) {
  return useListQuery(
    workspaceKeys.reminders.list(filters),
    (signal) => reminderService.list(filters, signal),
    options,
  );
}
