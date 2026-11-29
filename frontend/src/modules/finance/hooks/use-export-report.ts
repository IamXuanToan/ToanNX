"use client";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { downloadBlob } from "@/shares/lib/download-blob";
import { financeReportService } from "../services/finance-report.service";
import type { ReportFilters } from "../types/finance-report.types";

/** Tải bản xuất theo cùng bộ lọc báo cáo; lỗi trả qua thông báo. */
export function useExportReport(
  year: number,
  month: number | null,
  owner: string | null,
  filters: ReportFilters,
) {
  const t = useTranslations("finance.report");
  return useMutation({
    mutationFn: async (format: "xlsx" | "docx") => {
      const blob = await financeReportService.export(year, month, owner, filters, format);
      downloadBlob(
        blob,
        `finance-report-${year}${month ? `-${String(month).padStart(2, "0")}` : ""}.${format}`,
      );
    },
    onError: () => toast.error(t("exportFailed")),
  });
}
