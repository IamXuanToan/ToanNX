import { useQuery } from "@tanstack/react-query";

import { languageKeys } from "../constants/query-keys";
import { languageService } from "../services/language.service";

/**
 * Truy vấn danh sách ngôn ngữ đang bật (endpoint công khai `/system/languages/active`).
 *
 * @returns Kết quả truy vấn React Query.
 */
export function useActiveLanguages() {
  return useQuery({
    queryKey: languageKeys.active(),
    /**
     * Thực hiện `languageService.listActive` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `languageService.listActive`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    queryFn: ({ signal }) => languageService.listActive(signal),
    staleTime: 60_000,
  });
}
