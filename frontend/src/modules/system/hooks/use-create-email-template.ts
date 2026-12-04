import { useMutation, useQueryClient } from "@tanstack/react-query";

import { emailTemplateKeys } from "../constants/query-keys";
import { emailTemplateService } from "../services/email-template.service";
import type { EmailTemplateCreateInput } from "../types/email-template.types";

/**
 * Tạo mới một mẫu email.
 *
 * @returns Mutation tạo mẫu email.
 */
export function useCreateEmailTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    /**
     * Thực hiện `emailTemplateService.create` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `emailTemplateService.create`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: (input: EmailTemplateCreateInput) => emailTemplateService.create(input),
    /**
     * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
     */
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: emailTemplateKeys.all });
    },
  });
}
