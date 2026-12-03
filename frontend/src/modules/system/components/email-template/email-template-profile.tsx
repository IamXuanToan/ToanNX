"use client";

import type { ComponentProps, ReactNode } from "react";

import { Link, useRouter } from "@/i18n/navigation";
import { EditModeProvider } from "@/shares/components/common/edit-mode-provider";
import { FormPage } from "@/shares/components/common/form-page";
import { RecordDetailTabs } from "@/shares/components/common/record-detail-tabs";
import { QueryErrorState } from "@/shares/components/errors/query-error-state";
import { Skeleton } from "@/shares/components/ui/skeleton";

import { SYSTEM_ROUTES } from "../../constants/routes";
import { useCurrentUser } from "../../hooks/use-current-user";
import { useEmailTemplate } from "../../hooks/use-email-template";
import { EmailTemplateForm } from "./email-template-form";

/**
 * Hồ sơ chi tiết mẫu email: tải bản ghi, kiểm quyền sửa theo phạm vi (`SYSTEM` / `PERSONAL`),
 * nút chuyển sang chế độ chỉnh sửa và tab lịch sử thay đổi (`?tab=history`).
 *
 * @param props - ID bản ghi, quyền quản lý toàn hệ thống, slot lịch sử và ngữ cảnh điều hướng.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.isEditing - Cờ đang chỉnh sửa một bản ghi hiện có.
 * @param props.canManageAll - Cờ quyền `canManageAll` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.history - Nội dung lịch sử thay đổi của bản ghi, thường hiển thị trong tab riêng.
 * @param props.routeContext - Ngữ cảnh Admin hoặc Client Portal để chọn đường dẫn và cách hiển thị. Mặc định `"admin"`.
 * @returns Giao diện chi tiết mẫu email.
 */
export function EmailTemplateProfile({
  id,
  canUpdate,
  isEditing,
  canManageAll,
  history,
  routeContext = "admin",
}: {
  id: string;
  canUpdate: boolean;
  isEditing: boolean;
  canManageAll: boolean;
  history?: ReactNode;
  routeContext?: "admin" | "portal";
}) {
  const router = useRouter();
  const { data: currentUser } = useCurrentUser();
  const query = useEmailTemplate(id, true, routeContext === "portal");

  const resolvedBackHref = (
    routeContext === "portal" ? "/portal/email-templates" : SYSTEM_ROUTES.emailTemplates
  ) as ComponentProps<typeof Link>["href"];

  if (query.isPending) {
    return <Skeleton className="mx-auto h-96 w-full max-w-6xl rounded-xl" />;
  }

  if (query.isError) {
    return (
      <QueryErrorState
        error={query.error}
        onRetry={() => query.refetch()}
        backHref={resolvedBackHref}
      />
    );
  }

  const template = query.data;
  const canModify =
    canUpdate &&
    (canManageAll ||
      (template.scope === "PERSONAL" && template.owner?.id === currentUser?.user.id));

  const targetRoute =
    routeContext === "portal"
      ? { pathname: "/portal/email-templates/[id]" as const, params: { id } }
      : SYSTEM_ROUTES.emailTemplateDetail(id);

  return (
    <EditModeProvider canEdit={canModify}>
      <FormPage title={template.name} backHref={resolvedBackHref}>
        <RecordDetailTabs
          general={
            <EmailTemplateForm
              initial={template}
              canManageAll={canManageAll}
              canEdit={isEditing && canModify}
              routeContext={routeContext}
              onSuccess={() => {
                router.replace(targetRoute as Parameters<typeof router.replace>[0]);
              }}
            />
          }
          history={history}
        />
      </FormPage>
    </EditModeProvider>
  );
}
