"use client";
import { useTranslations } from "next-intl";
import { DonationTable } from "@/modules/utilities/components/donation/donation-table";
import { DatePicker } from "@/shares/components/common/date-picker";
import { PageHeader } from "@/shares/components/common/page-header";
import { Label } from "@/shares/components/ui/label";
import { Button } from "@/shares/components/ui/button";
import { Card, CardContent } from "@/shares/components/ui/card";
import { Skeleton } from "@/shares/components/ui/skeleton";
import { ErrorState } from "@/shares/components/errors/error-state";
import { formatVndText } from "@/shares/lib/number-format";
import { PortalDonationTrendChart } from "../dashboard/portal-donation-trend-chart";
import { PortalDonationGiftChart } from "./portal-donation-gift-chart";
import { usePortalDonationDashboard } from "./hooks/use-portal-donation-dashboard";

/**
 * Tổng quan quyên góp cá nhân, khoảng ngày, biểu đồ và bảng quản lý bình luận.
 *
 * @returns Cây React hiển thị giao dịch quyên góp theo dữ liệu và trạng thái hiện tại.
 */
export function PortalDonationDashboard() {
  const t = useTranslations("portal.donations");
  const state = usePortalDonationDashboard();
  const stats = state.stats.data;
  return (
    <div className="min-w-0 space-y-6">
      <PageHeader title={t("title")} description={t("subtitle")} />
      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 pt-6">
          <span className="text-muted-foreground text-sm">{t("dateRangeLabel")}</span>
          {(["all", "today", "7d", "30d", "custom"] as const).map((range) => (
            <Button
              key={range}
              variant={state.dateRange === range ? "default" : "outline"}
              onClick={() => state.setDateRange(range)}
            >
              {t(
                `range${range === "all" ? "All" : range === "today" ? "Today" : range === "custom" ? "Custom" : range}`,
              )}
            </Button>
          ))}
          {state.dateRange === "custom" ? (
            <div className="flex w-full flex-wrap gap-3">
              <Label className="space-y-1 text-sm">
                {t("fromDateLabel")}
                <DatePicker
                  value={state.customFrom}
                  onChange={state.setCustomFrom}
                  placeholder={t("fromDatePlaceholder")}
                />
              </Label>
              <Label className="space-y-1 text-sm">
                {t("toDateLabel")}
                <DatePicker
                  value={state.customTo}
                  onChange={state.setCustomTo}
                  placeholder={t("toDatePlaceholder")}
                />
              </Label>
              <Button variant="ghost" onClick={state.reset}>
                {t("resetRange")}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
      {state.stats.isError ? (
        <ErrorState onRetry={() => state.stats.refetch()} />
      ) : (
        <>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {(
              [
                ["totalAmount", stats ? formatVndText(stats.totalAmount) : null],
                ["totalCount", stats?.totalCount],
                ["hiddenCount", stats?.hiddenCount],
                ["censoredCount", stats?.censoredCount],
              ] as const
            ).map(([key, value]) => (
              <Card key={key} className="min-w-0">
                <CardContent className="space-y-2 pt-6">
                  <p className="text-muted-foreground text-sm">{t(key)}</p>
                  {state.stats.isPending ? (
                    <Skeleton className="h-8 w-28" />
                  ) : (
                    <p className="text-2xl font-semibold break-words tabular-nums">{value ?? 0}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="grid min-w-0 gap-4">
            <PortalDonationTrendChart data={stats?.dailyTrend} isLoading={state.stats.isPending} />
            <PortalDonationGiftChart byGift={stats?.byGift} isLoading={state.stats.isPending} />
          </div>
        </>
      )}
      {state.userId ? (
        <DonationTable
          ownerId={state.userId}
          canUpdate={state.canUpdate}
          dateFrom={state.dateFilter.date_from}
          dateTo={state.dateFilter.date_to}
        />
      ) : (
        <Skeleton className="h-64 w-full" />
      )}
    </div>
  );
}
