"use client";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/shares/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/shares/components/ui/chart";
import { formatCompactDisplayNumber, getNumberLocale } from "@/shares/lib/number-format";
import type { ReportSummary } from "../../types/finance-report.types";

/**
 * Biểu đồ toàn chiều ngang, trục tự bỏ nhãn khi màn hẹp.
 *
 * @param props - Dữ liệu và callback của component, gồm `data`.
 * @param props.data - Dữ liệu đã được caller hoặc request cung cấp.
 * @returns Cây React hiển thị báo cáo thu nhập theo dữ liệu và trạng thái hiện tại.
 */
export function FinanceReportChart({ data }: { data: ReportSummary }) {
  const t = useTranslations("finance.report");
  const format = useFormatter();
  const locale = useLocale();
  const rows = data.byMonth.length
    ? data.byMonth.map((row) => ({
        label: format.dateTime(new Date(data.year, row.month - 1, 1), { month: "short" }),
        total: Number(row.total),
      }))
    : data.byPlatform.map((row) => ({
        label: row.platform || t("unclassified"),
        total: Number(row.total),
      }));
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{t(data.byMonth.length ? "byMonth" : "byPlatform")}</CardTitle>
      </CardHeader>
      <CardContent className="min-w-0">
        <ChartContainer
          config={{ total: { label: t("total"), color: "var(--chart-1)" } }}
          className="aspect-auto h-80 w-full min-w-0"
        >
          <BarChart data={rows} margin={{ left: 0, right: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" minTickGap={24} tickLine={false} axisLine={false} />
            <YAxis
              width={56}
              tickFormatter={(value: number) =>
                formatCompactDisplayNumber(value, getNumberLocale(locale))
              }
              tickLine={false}
              axisLine={false}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="total" fill="var(--color-total)" radius={4} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
