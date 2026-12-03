"use client";

import { useTranslations } from "next-intl";

import { PermissionGate } from "@/modules/system/components/permission/permission-gate";
import { usePermission } from "@/modules/system/hooks/use-permission";
import { PageHeader } from "@/shares/components/common/page-header";
import { ForbiddenView } from "@/shares/components/errors/forbidden-view";

import { PageCreateButton } from "../../components/page/page-create-button";
import { PageTable } from "../../components/page/page-table";
import { PAGE_PATH_PERMISSIONS } from "../../permissions/page-path-permission";
import { PAGE_PERMISSIONS } from "../../permissions/page-permission";

/**
 * Trang danh sách trang công khai.
 *
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export function PageListView() {
  const t = useTranslations("utilities.customPages.pages");
  const canRead = usePermission(PAGE_PERMISSIONS.read);
  const canCreate = usePermission(PAGE_PERMISSIONS.create);
  const canUpdate = usePermission(PAGE_PERMISSIONS.update);
  const canDelete = usePermission(PAGE_PERMISSIONS.delete);
  const canManageAll = usePermission(PAGE_PERMISSIONS.manageAll);
  const canCreatePath = usePermission(PAGE_PATH_PERMISSIONS.create);
  const canUpdatePath = usePermission(PAGE_PATH_PERMISSIONS.update);

  if (!canRead) return <ForbiddenView />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("title")}
        actions={
          <PermissionGate permission={PAGE_PERMISSIONS.create}>
            <PageCreateButton canCreatePath={canCreatePath} canUpdatePath={canUpdatePath} />
          </PermissionGate>
        }
      />
      <PageTable
        canCreate={canCreate}
        canUpdate={canUpdate}
        canDelete={canDelete}
        showOwner={canManageAll}
      />
    </div>
  );
}
