import { useQuery } from "@tanstack/react-query";

import { pageFeedbackKeys } from "../constants/query-keys";
import { pageFeedbackService } from "../services/page-feedback.service";

/**
 * Truy vấn chi tiết một góp ý theo ID.
 *
 * @param id - ID góp ý.
 * @param enabled - Bật/tắt truy vấn.
 * @returns Kết quả truy vấn React Query.
 */
export function usePageFeedback(id: string, enabled = true) {
  return useQuery({
    queryKey: pageFeedbackKeys.detail(id),
    /**
     * Thực hiện `pageFeedbackService.get` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `pageFeedbackService.get`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    queryFn: ({ signal }) => pageFeedbackService.get(id, signal),
    enabled: Boolean(id) && enabled,
  });
}
