"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { sepayConnectionService } from "../services/sepay-connection.service";
import type { SepayPreviewRow } from "../types/sepay.types";

/**
 * Quản lý thao tác ghi `sepay-preview`, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation xem trước giao dịch SePay.
 */
export function useSepayPreview() {
  return useResourceMutation<{ dateFrom: string; dateTo: string }, SepayPreviewRow[]>({
    /**
     * Thực hiện `sepayConnectionService.preview` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `dateFrom`, `dateTo`.
     * @param options.dateFrom - Ngày bắt đầu khoảng cần lọc hoặc nhập dữ liệu.
     * @param options.dateTo - Ngày kết thúc khoảng cần lọc hoặc nhập dữ liệu.
     * @returns Dữ liệu phản hồi của `sepayConnectionService.preview`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: ({ dateFrom, dateTo }) => sepayConnectionService.preview(dateFrom, dateTo),
    invalidate: [financeKeys.all],
    success: false,
  });
}
