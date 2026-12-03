import { useMutation } from "@tanstack/react-query";

import { pageFeedbackService } from "../services/page-feedback.service";
import type { PageFeedbackPublicCreateInput } from "../types/page-feedback.types";

/**
 * Gửi góp ý ẩn danh từ khách vãng lai trên Custom Page hoặc ShortLink.
 *
 * @returns Mutation gửi góp ý công khai.
 */
export function useSubmitPublicFeedback() {
  return useMutation({
    /**
     * Thực hiện `pageFeedbackService.submitPublic` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `pageFeedbackService.submitPublic`; lỗi API được chuyển tới cơ chế xử
     * lý lỗi của React Query.
     */
    mutationFn: (input: PageFeedbackPublicCreateInput) => pageFeedbackService.submitPublic(input),
  });
}
