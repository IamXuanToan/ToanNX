"use client";

import { useTranslations } from "next-intl";

import { PageHeader } from "@/shares/components/common/page-header";
import { ForbiddenView } from "@/shares/components/errors/forbidden-view";

import { PermissionGate } from "../../components/permission/permission-gate";
import { SessionTable } from "../../components/auth-session/session-table";
import { SESSION_PERMISSIONS } from "../../permissions/session-permission";
import { usePermission } from "../../hooks/use-permission";

/**
 * Ghép các phần giao diện và kiểm quyền trang phiên đăng nhập.
 *
 * @returns Trang danh sách phiên toàn hệ thống, tách quyền đọc và thu hồi.
 */
export function SessionListView() {
  const t = useTranslations("system.auth.sessions");
  const canDelete = usePermission(SESSION_PERMISSIONS.sessionDelete);
  const canRevoke = usePermission(SESSION_PERMISSIONS.sessionRevoke);
  return (
    <PermissionGate permission={SESSION_PERMISSIONS.sessionRead} fallback={<ForbiddenView />}>
      <div className="space-y-6">
        <PageHeader title={t("title")} />
        <SessionTable canRevoke={canRevoke} canDelete={canDelete} />
      </div>
    </PermissionGate>
  );
}
