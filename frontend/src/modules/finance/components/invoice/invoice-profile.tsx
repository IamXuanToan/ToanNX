"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

import { FormPage } from "@/shares/components/common/form-page";
import { RecordDetailTabs } from "@/shares/components/common/record-detail-tabs";
import { QueryErrorState } from "@/shares/components/errors/query-error-state";
import { Skeleton } from "@/shares/components/ui/skeleton";

import { useFinanceRoutes } from "../../hooks/use-finance-routes";
import { useInvoice } from "../../hooks/use-invoice";
import { InvoiceForm } from "./invoice-form";

/**
 * Hiển thị phần giao diện chứng từ và kết nối các tương tác của component.
 *
 * @param props - Id, quyền sửa, slot lịch sử.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.history - Nội dung lịch sử thay đổi của bản ghi, thường hiển thị trong tab riêng.
 * @returns Chi tiết hóa đơn.
 */
export function InvoiceProfile({
  id,
  canUpdate,
  history,
}: {
  id: string;
  canUpdate: boolean;
  history?: ReactNode;
}) {
  const t = useTranslations("finance.invoices");
  const routes = useFinanceRoutes();
  const query = useInvoice(id);
  if (query.isPending) return <Skeleton className="mx-auto h-96 w-full max-w-6xl rounded-xl" />;
  if (query.isError)
    return (
      <QueryErrorState
        error={query.error}
        onRetry={() => query.refetch()}
        backHref={routes.invoices}
      />
    );
  return (
    <FormPage
      title={`${t(`docType.${query.data.docType}`)} ${query.data.number}`.trim()}
      backHref={routes.invoices}
    >
      <RecordDetailTabs
        general={<InvoiceForm invoice={query.data} disabled={!canUpdate} />}
        history={history}
      />
    </FormPage>
  );
}
