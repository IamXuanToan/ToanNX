import { apiClient } from "@/shares/lib/api/api-client";

import { WORKSPACE_API_ENDPOINTS } from "../constants/api-endpoints";
import type { WorkspaceDashboardSummary } from "../types/workspace-dashboard.types";

/** Service thống kê tổng quan Không gian cá nhân (BE `workspace_dashboard_service.py`). */
export const workspaceDashboardService = {
  /**
   * Thực hiện thao tác `summary` trên API tổng quan số liệu, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param ownerId - Khóa chính chủ sở hữu được dùng làm bộ lọc hoặc dữ liệu thao tác.
   * @param signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
   * @returns Promise chứa tổng hợp dashboard theo chủ sở hữu được yêu cầu, gồm chi tiêu, nhắc việc, dịch vụ và bảo hành.
   */
  async summary(ownerId?: string | null, signal?: AbortSignal): Promise<WorkspaceDashboardSummary> {
    return (
      await apiClient.get<WorkspaceDashboardSummary>(WORKSPACE_API_ENDPOINTS.dashboardSummary, {
        query: ownerId ? { ownerId } : undefined,
        signal,
      })
    ).data;
  },
};
