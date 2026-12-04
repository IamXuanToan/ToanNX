"use client";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { downloadBlob } from "@/shares/lib/download-blob";
import { financeReportService } from "../services/finance-report.service";
import type { ReportFilters } from "../types/finance-report.types";

/**
 * Tải bản xuất theo bộ lọc báo cáo và thông báo lỗi tải.
 *
 * @param year Năm báo cáo.
 * @param month Tháng báo cáo; null để xuất cả năm.
 * @param owner Chủ sở hữu được chọn trong phạm vi quyền hiện tại.
 * @param filters Bộ lọc của báo cáo đang hiển thị.
 * @returns Mutation nhận định dạng tệp cần tải.
 */
export function useExportReport(
  year: number,
  month: number | null,
  owner: string | null,
  filters: ReportFilters,
) {
  const t = useTranslations("finance.report");
  return useMutation({
    /**
     * Nhận nội dung báo cáo rồi khởi tạo tải xuống trên trình duyệt.
     *
     * @param format Định dạng tệp xuất.
     * @returns Promise hoàn tất khi đã khởi tạo tải xuống; lỗi API được chuyển tới mutation.
     */
    mutationFn: async (format: "xlsx" | "docx") => {
      const blob = await financeReportService.export(year, month, owner, filters, format);
      downloadBlob(
        blob,
        `finance-report-${year}${month ? `-${String(month).padStart(2, "0")}` : ""}.${format}`,
      );
    },
    /** Hiển thị thông báo khi xuất báo cáo thất bại. */
    onError: () => {
      toast.error(t("exportFailed"));
    },
  });
}
