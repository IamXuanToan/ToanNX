"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { sepayConnectionService } from "../services/sepay-connection.service";
import type { SepayImportResult } from "../types/sepay.types";

/**
 * Quản lý thao tác ghi `sepay-import`, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation nhập giao dịch đã chọn.
 */
export function useSepayImport() {
  return useResourceMutation<
    { dateFrom: string; dateTo: string; ids: string[] },
    SepayImportResult
  >({
    /**
     * Thực hiện `sepayConnectionService.import` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `dateFrom`, `dateTo`, `ids`.
     * @param options.dateFrom - Ngày bắt đầu khoảng cần lọc hoặc nhập dữ liệu.
     * @param options.dateTo - Ngày kết thúc khoảng cần lọc hoặc nhập dữ liệu.
     * @param options.ids - Danh sách khóa chính các bản ghi được chọn.
     * @returns Dữ liệu phản hồi của `sepayConnectionService.import`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: ({ dateFrom, dateTo, ids }) => sepayConnectionService.import(dateFrom, dateTo, ids),
    invalidate: [financeKeys.all],
    success: false,
  });
}
