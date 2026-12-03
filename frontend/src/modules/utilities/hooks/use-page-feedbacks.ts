import { useQuery } from "@tanstack/react-query";

import { pageFeedbackKeys } from "../constants/query-keys";
import { pageFeedbackService } from "../services/page-feedback.service";
import type { PageFeedbackFilters } from "../types/page-feedback.types";

/**
 * Truy vấn danh sách góp ý / báo lỗi ẩn danh có phân trang và lọc.
 *
 * @param filters - Tham số lọc danh sách.
 * @param enabled - Bật/tắt truy vấn theo quyền.
 * @returns Kết quả truy vấn React Query.
 */
export function usePageFeedbacks(filters: PageFeedbackFilters = {}, enabled = true) {
  return useQuery({
    queryKey: pageFeedbackKeys.list(filters),
    /**
     * Thực hiện `pageFeedbackService.list` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `pageFeedbackService.list`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    queryFn: ({ signal }) => pageFeedbackService.list(filters, signal),
    enabled,
  });
}
