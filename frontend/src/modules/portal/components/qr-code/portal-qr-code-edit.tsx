"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { useCurrentUser } from "@/modules/system/hooks/use-current-user";
import { useQrCode } from "@/modules/utilities/hooks/use-qr-code";
import { FormPage } from "@/shares/components/common/form-page";
import { RecordDetailTabs } from "@/shares/components/common/record-detail-tabs";
import { ForbiddenView } from "@/shares/components/errors/forbidden-view";
import { QueryErrorState } from "@/shares/components/errors/query-error-state";
import { Skeleton } from "@/shares/components/ui/skeleton";

import { PORTAL_ROUTES } from "../../constants/routes";
import { PortalQrCodeForm } from "./portal-qr-code-form";

/**
 * Component chi tiết và chỉnh sửa mã QR trong Client Portal.
 *
 * @param props - ID mã QR, cờ đang sửa và quyền quản lý mọi bản ghi.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canManageAll - Cờ quyền `canManageAll` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.history - Nội dung lịch sử thay đổi của bản ghi, thường hiển thị trong tab riêng.
 * @returns Giao diện chi tiết / chỉnh sửa mã QR.
 */
export function PortalQrCodeEdit({
  id,
  canUpdate,
  canManageAll = false,
  history,
}: {
  id: string;
  canUpdate: boolean;
  canManageAll?: boolean;
  history?: ReactNode;
}) {
  const t = useTranslations("portal.qrCodes");
  const { data: currentUser, isPending: isUserPending } = useCurrentUser();

  const { data: code, isLoading, isError, error, refetch } = useQrCode(id);

  if (isLoading || isUserPending) {
    return <Skeleton className="mx-auto h-96 w-full max-w-6xl rounded-xl" />;
  }

  if (isError || !code) {
    return (
      <QueryErrorState error={error} onRetry={() => refetch()} backHref={PORTAL_ROUTES.qrCodes} />
    );
  }

  if (code.ownerId !== currentUser?.user.id && !canManageAll) {
    return <ForbiddenView />;
  }

  return (
    <FormPage title={t("editTitle", { name: code.name })} backHref={PORTAL_ROUTES.qrCodes}>
      <RecordDetailTabs
        general={<PortalQrCodeForm code={code} disabled={!canUpdate} />}
        history={history}
      />
    </FormPage>
  );
}
