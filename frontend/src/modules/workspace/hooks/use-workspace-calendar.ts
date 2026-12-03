"use client";

import { useListQuery } from "@/shares/hooks/use-list-query";

import { workspaceKeys } from "../constants/query-keys";
import { workspaceCalendarService } from "../services/workspace-calendar.service";
import type { WorkspaceCalendarParams } from "../types/workspace-calendar.types";

/**
 * Tải sự kiện lịch theo khoảng ngày, giữ dữ liệu cũ khi đổi bộ lọc.
 *
 * @param params - Ngày đầu/cuối, loại sự kiện và owner được phép xem.
 * @param options - Cờ enabled để chỉ tải khi có quyền đọc lịch.
 * @param options.enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @returns Truy vấn sự kiện, trạng thái tải/lỗi và hàm thử lại.
 */
export function useWorkspaceCalendar(
  params: WorkspaceCalendarParams,
  options: { enabled?: boolean } = {},
) {
  return useListQuery(
    workspaceKeys.calendar(params),
    (signal) => workspaceCalendarService.get(params, signal),
    options,
  );
}
