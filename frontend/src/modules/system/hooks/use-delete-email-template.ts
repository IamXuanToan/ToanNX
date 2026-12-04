import { useMutation, useQueryClient } from "@tanstack/react-query";

import { emailTemplateKeys } from "../constants/query-keys";
import { emailTemplateService } from "../services/email-template.service";

/**
 * Xóa mềm mẫu email (không cho xóa mẫu hệ thống mặc định).
 *
 * @returns Mutation xóa mẫu email.
 */
export function useDeleteEmailTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    /**
     * Thực hiện `emailTemplateService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id: string) => emailTemplateService.delete(id),
    /**
     * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
     */
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: emailTemplateKeys.all });
    },
  });
}
