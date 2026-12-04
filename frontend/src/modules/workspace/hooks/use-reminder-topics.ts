"use client";

import { useListQuery } from "@/shares/hooks/use-list-query";

import { workspaceKeys } from "../constants/query-keys";
import { reminderTopicService } from "../services/reminder-topic.service";
import type { ReminderTopicFilters } from "../types/reminder-topic.types";

/**
 * Quản lý truy vấn chủ đề nhắc việc, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param filters - Điều kiện tìm kiếm, lọc, sắp xếp và phân trang của request. Mặc định `{}`.
 * @param options - Cấu hình tùy chọn cho thao tác hoặc hook. Mặc định `{}`.
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Danh sách Chủ đề nhắc việc (mặc định hệ thống và cá nhân).
 */
export function useReminderTopics(
  filters: ReminderTopicFilters = {},
  options: { enabled?: boolean } = {},
) {
  return useListQuery(
    workspaceKeys.reminderTopics.list(filters),
    (signal) => reminderTopicService.list(filters, signal),
    options,
  );
}
