"use client";

import { useQuery } from "@tanstack/react-query";

import { workspaceKeys } from "../constants/query-keys";
import { workspaceDashboardService } from "../services/workspace-dashboard.service";

/**
 * Quản lý truy vấn tổng quan số liệu, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param ownerId - Khóa chính chủ sở hữu được dùng làm bộ lọc hoặc dữ liệu thao tác.
 * @param enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác. Mặc định `true`.
 * @returns Số liệu tổng quan Không gian cá nhân + nhắc việc hôm nay.
 */
export function useWorkspaceDashboard(ownerId?: string | null, enabled = true) {
  return useQuery({
    queryKey: workspaceKeys.dashboardSummary(ownerId),
    /**
     * Thực hiện `workspaceDashboardService.summary` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `workspaceDashboardService.summary`; lỗi API được chuyển tới cơ chế xử
     * lý lỗi của React Query.
     */
    queryFn: ({ signal }) => workspaceDashboardService.summary(ownerId, signal),
    enabled,
  });
}
