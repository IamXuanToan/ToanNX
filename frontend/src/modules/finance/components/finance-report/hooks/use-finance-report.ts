"use client";

import { useSearchParams } from "next/navigation";

import { useExportReport } from "../../../hooks/use-export-report";
import type { ReportFilters } from "../../../types/finance-report.types";
import { useOwnerFilterOptions } from "../../../hooks/use-owner-filter-options";
import { useReportSummary } from "../../../hooks/use-report-summary";
import { INCOME_PERMISSIONS } from "../../../permissions/income-permission";

/**
 * State báo cáo: năm/tháng/người dùng đọc từ URL (`?year=&month=&owner=`) để mở thẳng từ dashboard.
 *
 * @returns Năm, tháng, người dùng, truy vấn, đổi kỳ.
 */
export function useFinanceReport() {
  const params = useSearchParams();
  const currentYear = new Date().getFullYear();
  const urlYear = Number.parseInt(params.get("year") ?? "", 10);
  const initialYear =
    Number.isFinite(urlYear) && urlYear >= 2000 && urlYear <= 2100 ? urlYear : currentYear;
  const initialMonth = Number(params.get("month")) || null;
  const { isPortal, personalOwnerId, scopeReady, canFilterOwner, ownerOptions } =
    useOwnerFilterOptions(INCOME_PERMISSIONS.manageAll);

  const initialOwner = isPortal
    ? []
    : (params.get("owner") ?? "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

  const year = initialYear;
  const month = initialMonth && initialMonth >= 1 && initialMonth <= 12 ? initialMonth : null;
  const owner = initialOwner;

  const ownerQuery = isPortal ? personalOwnerId : owner.length ? owner.join(",") : null;
  const filters: ReportFilters = {
    scope: isPortal ? "PERSONAL" : canFilterOwner ? "ADMIN" : undefined,
    platform: params.get("platform") || undefined,
    currency: params.get("currency") || undefined,
    taxStatus: params.get("taxStatus") || undefined,
    source: params.get("source") || undefined,
    amountStatus: params.get("amountStatus") || undefined,
    search: params.get("search") || undefined,
    needsReview: params.has("needsReview") ? params.get("needsReview") === "true" : undefined,
    hasInvoice: params.has("hasInvoice") ? params.get("hasInvoice") === "true" : undefined,
  };
  const query = useReportSummary(year, month, ownerQuery, { enabled: scopeReady, filters });
  const exportReport = useExportReport(year, month, ownerQuery, filters);

  const setPeriod = (nextYear: number, nextMonth: number | null, nextOwner: string[]) => {
    const search = new URLSearchParams(window.location.search);
    search.set("year", String(nextYear));
    search.delete("page");
    if (nextMonth) {
      search.set("month", String(nextMonth));
    } else {
      search.delete("month");
    }
    if (!isPortal && nextOwner.length) {
      search.set("owner", nextOwner.join(","));
    } else {
      search.delete("owner");
    }
    const queryStr = search.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${queryStr ? `?${queryStr}` : ""}`,
    );
  };

  return {
    year,
    month,
    owner,
    ownerQuery,
    canFilterOwner,
    ownerOptions,
    years: Array.from({ length: 6 }, (_, index) => new Date().getFullYear() - index),
    query,
    exportReport,
    setYear: (value: number) => setPeriod(value, month, owner),
    setMonth: (value: number | null) => setPeriod(year, value, owner),
    setOwner: (value: string[]) => setPeriod(year, month, value),
  };
}
