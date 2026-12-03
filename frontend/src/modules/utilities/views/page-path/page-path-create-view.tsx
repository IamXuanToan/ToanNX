"use client";

import { useTranslations } from "next-intl";

import { usePermission } from "@/modules/system/hooks/use-permission";
import { FormPage } from "@/shares/components/common/form-page";
import { ForbiddenView } from "@/shares/components/errors/forbidden-view";

import { PagePathForm } from "../../components/page-path/page-path-form";
import { PAGE_PATH_PERMISSIONS } from "../../permissions/page-path-permission";

/**
 * Trang tạo đường dẫn giữa.
 *
 * @returns Cây React hiển thị đường dẫn trang theo dữ liệu và trạng thái hiện tại.
 */
export function PagePathCreateView() {
  const t = useTranslations("utilities.customPages.paths");
  const canCreate = usePermission(PAGE_PATH_PERMISSIONS.create);
  if (!canCreate) return <ForbiddenView />;
  return (
    <FormPage title={t("create")}>
      <PagePathForm />
    </FormPage>
  );
}
