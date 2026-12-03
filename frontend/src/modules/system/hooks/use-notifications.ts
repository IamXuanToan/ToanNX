"use client";

import { useInfiniteQuery } from "@tanstack/react-query";

import { notificationKeys } from "../constants/query-keys";
import { notificationService } from "../services/notification.service";
import type { NotificationScope } from "../types/notification.types";

/**
 * Điều phối dữ liệu và các tương tác của giao diện thông báo.
 *
 * @param scope - Tab.
 * @param enabled - Chỉ tải khi mở chuông.
 * @returns Danh sách vô hạn (20/lần).
 */
export function useNotifications(scope: NotificationScope, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: notificationKeys.bell(scope),
    /**
     * Thực hiện `notificationService.list` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `pageParam`, `signal`.
     * @param options.pageParam - Số trang do truy vấn vô hạn cung cấp cho lần tải hiện tại.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `notificationService.list`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    queryFn: ({ pageParam, signal }) => notificationService.list(scope, pageParam, signal),
    initialPageParam: 1,
    /**
     * Đọc dữ liệu `getNextPageParam` phục vụ hiển thị hoặc thao tác thông báo.
     *
     * @param last - Phần tử hoặc dữ liệu cuối cùng đã đọc.
     * @returns Số trang tiếp theo khi còn kết quả, hoặc undefined để React Query dừng tải thêm.
     */
    getNextPageParam: (last) =>
      last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined,
    enabled,
  });
}
