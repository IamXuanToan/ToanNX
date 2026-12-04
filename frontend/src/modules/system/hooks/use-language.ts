import { useQuery } from "@tanstack/react-query";

import { languageKeys } from "../constants/query-keys";
import { languageService } from "../services/language.service";

/**
 * Truy vấn chi tiết một ngôn ngữ theo ID.
 *
 * @param id - ID ngôn ngữ.
 * @param enabled - Bật/tắt truy vấn.
 * @returns Kết quả truy vấn React Query.
 */
export function useLanguage(id: string, enabled = true) {
  return useQuery({
    queryKey: languageKeys.detail(id),
    /**
     * Thực hiện `languageService.get` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `languageService.get`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => languageService.get(id, signal),
    enabled: Boolean(id) && enabled,
  });
}
