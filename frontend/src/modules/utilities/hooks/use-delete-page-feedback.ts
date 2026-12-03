import { useMutation, useQueryClient } from "@tanstack/react-query";

import { pageFeedbackKeys } from "../constants/query-keys";
import { pageFeedbackService } from "../services/page-feedback.service";

/**
 * Xóa mềm một bản ghi góp ý.
 *
 * @returns Mutation xóa góp ý.
 */
export function useDeletePageFeedback() {
  const queryClient = useQueryClient();
  return useMutation({
    /**
     * Thực hiện `pageFeedbackService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id: string) => pageFeedbackService.delete(id),
    /**
     * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
     */
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: pageFeedbackKeys.all });
    },
  });
}
