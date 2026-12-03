import { useMutation } from "@tanstack/react-query";

import { emailTemplateService } from "../services/email-template.service";

/**
 * Xem trước mẫu email sau khi trộn dữ liệu giả lập theo ngôn ngữ.
 *
 * @returns Mutation xem trước mẫu email.
 */
export function usePreviewEmailTemplate() {
  return useMutation({
    /**
     * Thực hiện `emailTemplateService.preview` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `id`, `sampleData`, `locale` = "vi".
     * @param options.id - Khóa chính bản ghi cần thao tác.
     * @param options.sampleData - Dữ liệu mẫu dùng khi xem trước mẫu nội dung.
     * @param options.locale - Mã ngôn ngữ dùng để dịch nội dung và dựng URL. Mặc định `"vi"`.
     * @returns Dữ liệu phản hồi của `emailTemplateService.preview`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: ({
      id,
      sampleData,
      locale = "vi",
    }: {
      id: string;
      sampleData: Record<string, unknown>;
      locale?: string;
    }) => emailTemplateService.preview(id, sampleData, locale),
  });
}
