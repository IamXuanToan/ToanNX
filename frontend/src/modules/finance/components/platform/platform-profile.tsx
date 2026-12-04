"use client";

import type { ReactNode } from "react";

import { FormPage } from "@/shares/components/common/form-page";
import { RecordDetailTabs } from "@/shares/components/common/record-detail-tabs";
import { QueryErrorState } from "@/shares/components/errors/query-error-state";
import { Skeleton } from "@/shares/components/ui/skeleton";

import { useFinanceRoutes } from "../../hooks/use-finance-routes";
import { usePlatform } from "../../hooks/use-platform";
import { PlatformForm } from "./platform-form";
import { PlatformTaxRatesSection } from "./platform-tax-rates-section";

/**
 * Chi tiết nền tảng: form + phím tắt quy tắc phân loại + lịch sử khấu trừ + lịch sử thay đổi (slot).
 *
 * @param props - Id, quyền sửa nền tảng & quyền quản lý quy tắc phân loại, slot lịch sử.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canReadRules - Cờ quyền `canReadRules` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.canCreateRule - Cờ quyền `canCreateRule` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.canUpdateRule - Cờ quyền `canUpdateRule` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.canDeleteRule - Cờ quyền `canDeleteRule` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.history - Nội dung lịch sử thay đổi của bản ghi, thường hiển thị trong tab riêng.
 * @returns Trang chi tiết.
 */
export function PlatformProfile({
  id,
  canUpdate,
  canReadRules = false,
  canCreateRule = false,
  canUpdateRule = false,
  canDeleteRule = false,
  history,
}: {
  id: string;
  canUpdate: boolean;
  canReadRules?: boolean;
  canCreateRule?: boolean;
  canUpdateRule?: boolean;
  canDeleteRule?: boolean;
  history?: ReactNode;
}) {
  const routes = useFinanceRoutes();
  const query = usePlatform(id);
  if (query.isPending) return <Skeleton className="mx-auto h-96 w-full max-w-6xl rounded-xl" />;
  if (query.isError)
    return (
      <QueryErrorState
        error={query.error}
        onRetry={() => query.refetch()}
        backHref={routes.platforms}
      />
    );
  return (
    <FormPage title={query.data.name} backHref={routes.platforms}>
      <RecordDetailTabs
        general={
          <div className="space-y-6">
            <PlatformForm
              platform={query.data}
              disabled={!canUpdate}
              canReadRules={canReadRules}
              canCreateRule={canCreateRule}
              canUpdateRule={canUpdateRule}
              canDeleteRule={canDeleteRule}
            />
            <PlatformTaxRatesSection platformId={id} canUpdate={canUpdate} />
          </div>
        }
        history={history}
      />
    </FormPage>
  );
}
