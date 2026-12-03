"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { downloadBlob } from "@/shares/lib/download-blob";

import { incomeService } from "../services/income.service";
import type { IncomeFilters } from "../types/income.types";

const CSV_FILENAME = "thu-nhap.csv";

/**
 * Xuất CSV qua API client để tự làm mới phiên, báo lỗi đã dịch và chỉ tải khi nhận Blob thành công.
 *
 * @returns Mutation nhận bộ lọc hiện tại, giữ cache bảng và không hiện toast lưu dữ liệu.
 */
export function useExportIncomes() {
  return useResourceMutation<IncomeFilters, Blob>({
    /**
     * Đọc toàn bộ kết quả khớp bộ lọc, không dùng phân trang của bảng.
     *
     * @param filters - Bộ lọc và owner đã được hook bảng giới hạn theo Portal/Admin.
     * @returns Blob CSV sau xử lý xác thực/timeout của API client.
     */
    mutationFn: (filters) => incomeService.exportCsv(filters),
    invalidate: [],
    success: false,
    /**
     * Khởi động tải file sau khi endpoint trả thành công.
     *
     * @param blob - Nội dung CSV đã nhận đầy đủ.
     */
    onSuccess: (blob) => downloadBlob(blob, CSV_FILENAME),
  });
}
