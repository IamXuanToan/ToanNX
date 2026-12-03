"use client";

import { usePermission } from "@/modules/system/hooks/use-permission";
import { ForbiddenView } from "@/shares/components/errors/forbidden-view";

import { FinanceDashboard } from "../../components/dashboard/finance-dashboard";
import { REPORT_PERMISSIONS } from "../../permissions/report-permission";

/**
 * Trang tổng quan tài chính.
 *
 * @returns Cây React hiển thị tổng quan số liệu theo dữ liệu và trạng thái hiện tại.
 */
export function FinanceDashboardView() {
  if (!usePermission(REPORT_PERMISSIONS.read)) return <ForbiddenView />;
  return <FinanceDashboard />;
}
