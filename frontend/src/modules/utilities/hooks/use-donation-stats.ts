"use client";
import { useQuery } from "@tanstack/react-query";
import { donationKeys } from "../constants/query-keys";
import { donationService } from "../services/donation.service";

/**
 * Đọc thống kê cùng kỳ ngày và owner với màn quyên góp.
 *
 * @param params - Bộ lọc ngày, trang và owner đã giới hạn theo quyền ở caller.
 * @param enabled - Chỉ tải khi quyền và tài khoản đã sẵn sàng.
 * @returns Truy vấn thống kê, giữ trạng thái lỗi để caller cho thử lại.
 */
export function useDonationStats(
  params: NonNullable<Parameters<typeof donationService.stats>[0]>,
  enabled: boolean,
) {
  return useQuery({
    queryKey: donationKeys.stats(params),
    /**
     * Tải thống kê với tín hiệu hủy.
     *
     * @param context - Ngữ cảnh query.
     * @param context.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Thống kê quyên góp.
     */
    queryFn: ({ signal }) => donationService.stats(params, signal),
    enabled,
  });
}
