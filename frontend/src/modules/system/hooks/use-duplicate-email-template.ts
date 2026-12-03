import { useMutation, useQueryClient } from "@tanstack/react-query";

import { emailTemplateKeys } from "../constants/query-keys";
import { emailTemplateService } from "../services/email-template.service";

/**
 * Nhân bản mẫu email thành bản `PERSONAL` riêng của người dùng hiện tại.
 *
 * @returns Mutation nhân bản mẫu email.
 */
export function useDuplicateEmailTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    /**
     * Thực hiện `emailTemplateService.duplicate` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     * @returns Dữ liệu phản hồi của `emailTemplateService.duplicate`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: (id: string) => emailTemplateService.duplicate(id),
    /**
     * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
     */
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: emailTemplateKeys.all });
    },
  });
}
