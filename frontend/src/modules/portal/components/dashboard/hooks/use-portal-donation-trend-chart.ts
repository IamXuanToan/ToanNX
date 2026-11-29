"use client";
import { useState } from "react";
import type { DonationDailyTrend } from "@/modules/utilities/types/donation.types";

/** Chọn chỉ số và định dạng nhãn ngày, không phụ thuộc timezone khi đọc YYYY-MM-DD. */
export function usePortalDonationTrendChart(data: DonationDailyTrend[]) {
  const [viewMode, setViewMode] = useState<"both" | "amount" | "count">("both");
  const formattedData = data.map((item) => ({
    ...item,
    label: item.date ? item.date.split("-").slice(1).reverse().join("/") : "",
  }));
  return { viewMode, setViewMode, formattedData };
}
