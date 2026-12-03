import { useMutation, useQueryClient } from "@tanstack/react-query";

import { pageFeedbackKeys } from "../constants/query-keys";
import { pageFeedbackService } from "../services/page-feedback.service";
import type { PageFeedbackUpdateInput } from "../types/page-feedback.types";

/**
 * Cập nhật trạng thái hoặc ghi chú xử lý cho một góp ý.
 *
 * @returns Mutation cập nhật góp ý.
 */
export function useUpdatePageFeedback() {
  const queryClient = useQueryClient();
  return useMutation({
    /**
     * Thực hiện `pageFeedbackService.update` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `id`, `input`.
     * @param options.id - Khóa chính bản ghi cần thao tác.
     * @param options.input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `pageFeedbackService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: ({ id, input }: { id: string; input: PageFeedbackUpdateInput }) =>
      pageFeedbackService.update(id, input),
    /**
     * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
     *
     * @param _data - Kết quả mutation mà callback này không sử dụng trực tiếp.
     * @param options - Các tham số của thao tác, gồm `id`.
     * @param options.id - Khóa chính bản ghi cần thao tác.
     */
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: pageFeedbackKeys.all });
      queryClient.invalidateQueries({ queryKey: pageFeedbackKeys.detail(id) });
    },
  });
}
