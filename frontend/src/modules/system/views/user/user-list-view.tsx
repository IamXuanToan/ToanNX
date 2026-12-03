"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Link } from "@/i18n/navigation";
import { PermissionGate } from "@/modules/system/components/permission/permission-gate";
import { usePermission } from "@/modules/system/hooks/use-permission";
import { PageHeader } from "@/shares/components/common/page-header";
import { ForbiddenView } from "@/shares/components/errors/forbidden-view";
import { Button } from "@/shares/components/ui/button";

import { UserTable } from "../../components/user/user-table";
import { USER_PERMISSIONS } from "../../permissions/user-permission";
import { SYSTEM_ROUTES } from "../../constants/routes";

/**
 * Trang danh sách người dùng.
 *
 * @param props - Dữ liệu và callback của component, gồm `roleFilter`.
 * @param props.roleFilter - Nội dung bộ lọc vai trò được ghép từ caller.
 * @returns Giao diện danh sách người dùng.
 */
export function UserListView({ roleFilter }: { roleFilter?: ReactNode }) {
  const t = useTranslations("system.account.users");
  const canRead = usePermission(USER_PERMISSIONS.userRead);
  const canCreate = usePermission(USER_PERMISSIONS.userCreate);
  const canUpdate = usePermission(USER_PERMISSIONS.userUpdate);
  const canDelete = usePermission(USER_PERMISSIONS.userDelete);
  if (!canRead) return <ForbiddenView />;
  return (
    <div className="space-y-6">
      <PageHeader
        title={t("title")}
        actions={
          <PermissionGate permission={USER_PERMISSIONS.userCreate}>
            <Button asChild>
              <Link href={SYSTEM_ROUTES.userCreate}>
                <Plus />
                {t("create")}
              </Link>
            </Button>
          </PermissionGate>
        }
      />
      <UserTable
        canCreate={canCreate}
        canUpdate={canUpdate}
        canDelete={canDelete}
        roleFilter={roleFilter}
      />
    </div>
  );
}
