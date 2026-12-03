"use client";

import { useLocale, useTranslations } from "next-intl";
import { Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/shares/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/shares/components/ui/chart";
import { formatCompactDisplayNumber, getNumberLocale } from "@/shares/lib/number-format";

import type { MonthPoint } from "../../lib/report-series";

/**
 * Hiển thị phần giao diện tổng quan số liệu và kết nối các tương tác của component.
 *
 * @param props - Dữ liệu 12 tháng.
 * @param props.points - Các điểm số liệu dùng để dựng biểu đồ.
 * @returns Số giao dịch (cột) + trung bình mỗi giao dịch (đường).
 */
export function FinanceCountChart({ points }: { points: MonthPoint[] }) {
  const t = useTranslations("finance.dashboard");
  const locale = useLocale();
  const numberLocale = getNumberLocale(locale);
  const config = {
    count: { label: t("kpi.count"), color: "var(--chart-4)" },
    average: { label: t("average"), color: "var(--chart-1)" },
  } satisfies ChartConfig;
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle className="text-base">{t("charts.count")}</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={config} className="aspect-auto h-64 w-full">
          <ComposedChart data={points} margin={{ left: 8, right: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} />
            <YAxis
              yAxisId="count"
              tickLine={false}
              axisLine={false}
              width={32}
              allowDecimals={false}
            />
            <YAxis
              yAxisId="average"
              orientation="right"
              tickLine={false}
              axisLine={false}
              width={56}
              tickFormatter={(value: number) => formatCompactDisplayNumber(value, numberLocale)}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar yAxisId="count" dataKey="count" fill="var(--color-count)" radius={4} />
            <Line
              yAxisId="average"
              dataKey="average"
              stroke="var(--color-average)"
              strokeWidth={2}
              dot={false}
            />
          </ComposedChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
