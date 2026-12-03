import { useQuery } from "@tanstack/react-query";

import { emailTemplateKeys } from "../constants/query-keys";
import { emailTemplateService } from "../services/email-template.service";
import type { EmailTemplateFilters } from "../types/email-template.types";

/**
 * Truy vấn danh sách mẫu email có phân trang và lọc.
 *
 * @param filters - Tham số lọc danh sách.
 * @param enabled - Bật/tắt truy vấn theo quyền.
 * @returns Kết quả truy vấn React Query.
 */
export function useEmailTemplates(filters: EmailTemplateFilters = {}, enabled = true) {
  return useQuery({
    queryKey: emailTemplateKeys.list(filters),
    /**
     * Thực hiện `emailTemplateService.list` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `emailTemplateService.list`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    queryFn: ({ signal }) => emailTemplateService.list(filters, signal),
    enabled,
  });
}
