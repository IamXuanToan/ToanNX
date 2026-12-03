import { useQuery } from "@tanstack/react-query";

import { emailTemplateKeys } from "../constants/query-keys";
import { emailTemplateService } from "../services/email-template.service";

/**
 * Truy vấn chi tiết một mẫu email theo ID.
 *
 * @param id - ID mẫu email.
 * @param enabled - Bật/tắt truy vấn.
 * @param portalOnly - Khóa phạm vi Portal và tách cache khỏi chi tiết Admin.
 * @returns Kết quả truy vấn React Query.
 */
export function useEmailTemplate(id: string, enabled = true, portalOnly = false) {
  return useQuery({
    queryKey: portalOnly ? emailTemplateKeys.portalDetail(id) : emailTemplateKeys.detail(id),
    /**
     * Đọc mẫu theo ngữ cảnh hiện tại, giữ AbortSignal của React Query.
     *
     * @param options - Tín hiệu hủy truy vấn.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Chi tiết mẫu đã qua kiểm phạm vi của API.
     */
    queryFn: ({ signal }) =>
      portalOnly
        ? emailTemplateService.getForPortal(id, signal)
        : emailTemplateService.get(id, signal),
    enabled: Boolean(id) && enabled,
  });
}
