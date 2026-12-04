"use client";

import type { ReactNode } from "react";

import { FormPage } from "@/shares/components/common/form-page";
import { RecordDetailTabs } from "@/shares/components/common/record-detail-tabs";
import { QueryErrorState } from "@/shares/components/errors/query-error-state";
import { Skeleton } from "@/shares/components/ui/skeleton";

import { SYSTEM_ROUTES } from "../../constants/routes";
import { RoleForm } from "./role-form";
import { useRoleProfile } from "./hooks/use-role-profile";

/**
 * Chi tiết vai trò: đúng `RoleForm` của trang tạo (thông tin, trạng thái, quyền), lưu bằng một nút.
 *
 * @param props - Id vai trò, quyền của người xem, slot lịch sử thay đổi (page ghép từ journal).
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canReadPermissions - Cờ quyền `canReadPermissions` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canAssignPermissions - Cờ quyền `canAssignPermissions` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.history - Nội dung lịch sử thay đổi của bản ghi, thường hiển thị trong tab riêng.
 * @returns Chi tiết vai trò.
 */
export function RoleProfile({
  id,
  canUpdate,
  canReadPermissions,
  canAssignPermissions,
  history,
}: {
  id: string;
  canUpdate: boolean;
  canReadPermissions: boolean;
  canAssignPermissions: boolean;
  history?: ReactNode;
}) {
  const { role, editable } = useRoleProfile(id);

  if (role.isPending) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <Skeleton className="h-9 w-64 rounded-lg" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }
  if (role.isError)
    return (
      <QueryErrorState
        error={role.error}
        onRetry={() => role.refetch()}
        backHref={SYSTEM_ROUTES.roles}
      />
    );

  return (
    <FormPage title={role.data.name} backHref={SYSTEM_ROUTES.roles}>
      <RecordDetailTabs
        general={
          <RoleForm
            role={role.data}
            disabled={!canUpdate || !editable}
            canReadPermissions={canReadPermissions}
            canAssignPermissions={canAssignPermissions && editable}
          />
        }
        history={history}
      />
    </FormPage>
  );
}
