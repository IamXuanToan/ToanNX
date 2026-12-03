"use client";

import { useQuery } from "@tanstack/react-query";

import { webhookKeys } from "../constants/query-keys";
import { webhookService } from "../services/webhook.service";

/**
 * Quản lý truy vấn webhook, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @returns Truy vấn danh mục webhook.
 */
export function useWebhooks() {
  return useQuery({
    queryKey: webhookKeys.all,
    /**
     * Thực hiện `webhookService.list` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `webhookService.list`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => webhookService.list(signal),
  });
}
