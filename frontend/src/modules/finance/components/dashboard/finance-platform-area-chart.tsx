"use client";

import { useLocale, useTranslations } from "next-intl";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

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

import { platformChartConfigItem } from "../../constants/chart-colors";

/**
 * Hiển thị phần giao diện tổng quan số liệu và kết nối các tương tác của component.
 *
 * @param props - Nền tảng + 12 dòng VNĐ theo nền tảng; màu theo nền tảng; nhãn tháng.
 * @param props.platforms - Các nền tảng cần biểu diễn hoặc dùng làm lựa chọn.
 * @param props.colors - Bản đồ màu của từng chuỗi hoặc nhóm dữ liệu.
 * @param props.rows - Các bản ghi được chọn để thao tác hàng loạt.
 * @param props.monthLabel - Callback `monthLabel` của caller; tham số và kiểu kết quả theo hợp đồng đã khai báo.
 * @returns Vùng chồng
 * theo nền tảng.
 */
export function FinancePlatformAreaChart({
  platforms,
  colors,
  rows,
  monthLabel,
}: {
  platforms: string[];
  colors?: Record<string, string>;
  rows: Record<string, number>[];
  monthLabel: (month: number) => string;
}) {
  const t = useTranslations("finance.dashboard");
  const locale = useLocale();
  const numberLocale = getNumberLocale(locale);
  const keys = platforms.map((_, index) => `p${index}`);
  const config = Object.fromEntries(
    platforms.map((name, index) => [
      keys[index],
      platformChartConfigItem(name, colors?.[name], index),
    ]),
  ) satisfies ChartConfig;
  const data = rows.map((row) => ({
    label: monthLabel(row.month),
    ...Object.fromEntries(platforms.map((name, index) => [keys[index], row[name] ?? 0])),
  }));
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle className="text-base">{t("charts.platforms")}</CardTitle>
      </CardHeader>
      <CardContent>
        {platforms.length === 0 ? (
          <div className="text-muted-foreground flex h-64 items-center justify-center text-center text-xs">
            {t("charts.empty")}
          </div>
        ) : (
          <ChartContainer config={config} className="aspect-auto h-64 w-full">
            <AreaChart data={data} margin={{ left: 8, right: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={56}
                tickFormatter={(value: number) => formatCompactDisplayNumber(value, numberLocale)}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              {keys.map((key) => (
                <Area
                  key={key}
                  dataKey={key}
                  stackId="platforms"
                  type="monotone"
                  stroke={`var(--color-${key})`}
                  fill={`var(--color-${key})`}
                  fillOpacity={0.35}
                />
              ))}
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}
