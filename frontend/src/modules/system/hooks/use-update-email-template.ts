import { useMutation, useQueryClient } from "@tanstack/react-query";

import { emailTemplateKeys } from "../constants/query-keys";
import { emailTemplateService } from "../services/email-template.service";
import type { EmailTemplateUpdateInput } from "../types/email-template.types";

/**
 * Cập nhật thông tin hoặc nội dung mẫu email.
 *
 * @returns Mutation cập nhật mẫu email.
 */
export function useUpdateEmailTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    /**
     * Thực hiện `emailTemplateService.update` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `id`, `input`.
     * @param options.id - Khóa chính bản ghi cần thao tác.
     * @param options.input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `emailTemplateService.update`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: ({ id, input }: { id: string; input: EmailTemplateUpdateInput }) =>
      emailTemplateService.update(id, input),
    /**
     * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
     *
     * @param _data - Kết quả mutation mà callback này không sử dụng trực tiếp.
     * @param options - Các tham số của thao tác, gồm `id`.
     * @param options.id - Khóa chính bản ghi cần thao tác.
     */
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: emailTemplateKeys.all });
      queryClient.invalidateQueries({ queryKey: emailTemplateKeys.detail(id) });
    },
  });
}
