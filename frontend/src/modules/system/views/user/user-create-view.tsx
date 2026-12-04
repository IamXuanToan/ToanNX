"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { usePermission } from "@/modules/system/hooks/use-permission";
import { FormPage } from "@/shares/components/common/form-page";
import { ForbiddenView } from "@/shares/components/errors/forbidden-view";

import { UserForm } from "../../components/user/user-form";
import { USER_PERMISSIONS } from "../../permissions/user-permission";

/**
 * Trang tạo người dùng (có thể sao chép từ người dùng khác).
 *
 * @param props - Id người dùng nguồn khi sao chép; phần mở rộng của module khác (page ghép).
 * @param props.copyFrom - Khóa chính bản ghi nguồn dùng khi tạo bản sao.
 * @param props.extensions - Nội dung mở rộng do nơi sử dụng cung cấp cho form hoặc khung giao diện.
 * @returns Giao diện tạo người dùng, hoặc màn không có quyền.
 */
export function UserCreateView({
  copyFrom,
  extensions,
}: {
  copyFrom?: string;
  extensions?: ReactNode;
}) {
  const t = useTranslations("system.account.users");
  const canCreate = usePermission(USER_PERMISSIONS.userCreate);
  if (!canCreate) return <ForbiddenView />;
  return (
    <FormPage title={t("create")}>
      <UserForm copyFrom={copyFrom} extensions={extensions} />
    </FormPage>
  );
}
