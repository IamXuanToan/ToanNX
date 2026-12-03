"use client";

import { RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { FormPage } from "@/shares/components/common/form-page";
import { RecordDetailTabs } from "@/shares/components/common/record-detail-tabs";
import { QueryErrorState } from "@/shares/components/errors/query-error-state";
import { Button } from "@/shares/components/ui/button";
import { Skeleton } from "@/shares/components/ui/skeleton";
import { formatExplicitDate } from "@/shares/lib/date-time-format";

import { useFinanceRoutes } from "../../hooks/use-finance-routes";
import { useIncome } from "../../hooks/use-income";
import { useRecalculateIncomeTax } from "../../hooks/use-recalculate-income-tax";
import { useRefreshIncomeRate } from "../../hooks/use-refresh-income-rate";
import { IncomeForm } from "./income-form";

/**
 * Chi tiết giao dịch: form + nút "Tính lại theo nền tảng" (bỏ thuế tay), "Lấy lại tỷ giá" (tỷ giá tự động).
 *
 * @param props - Id, quyền sửa, slot lịch sử.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.history - Nội dung lịch sử thay đổi của bản ghi, thường hiển thị trong tab riêng.
 * @returns Trang chi tiết.
 */
export function IncomeProfile({
  id,
  canUpdate,
  history,
}: {
  id: string;
  canUpdate: boolean;
  history?: ReactNode;
}) {
  const t = useTranslations("finance.incomes");
  const routes = useFinanceRoutes();
  const query = useIncome(id);
  const recalculate = useRecalculateIncomeTax();
  const refreshRate = useRefreshIncomeRate();
  if (query.isPending) return <Skeleton className="mx-auto h-96 w-full max-w-6xl rounded-xl" />;
  if (query.isError)
    return (
      <QueryErrorState
        error={query.error}
        onRetry={() => query.refetch()}
        backHref={routes.incomes}
      />
    );
  const income = query.data;
  return (
    <FormPage
      title={t("detailTitle", { date: formatExplicitDate(income.receivedDate) })}
      backHref={routes.incomes}
      actions={
        canUpdate ? (
          <div className="flex gap-2">
            {income.rateSource === "API" ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => refreshRate.mutate(id)}
                disabled={refreshRate.isPending}
              >
                <RefreshCw />
                {t("actions.refreshRate")}
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              onClick={() => recalculate.mutate({ ids: [id], resetManual: true })}
              disabled={recalculate.isPending}
            >
              {t("actions.recalculate")}
            </Button>
          </div>
        ) : null
      }
    >
      <RecordDetailTabs
        general={<IncomeForm income={income} disabled={!canUpdate} />}
        history={history}
      />
    </FormPage>
  );
}
