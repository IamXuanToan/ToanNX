import { useMutation, useQueryClient } from "@tanstack/react-query";

import { languageKeys } from "../constants/query-keys";
import { languageService } from "../services/language.service";
import type { LanguageCreateInput } from "../types/language.types";

/**
 * Tạo mới một ngôn ngữ hệ thống.
 *
 * @returns Mutation tạo ngôn ngữ.
 */
export function useCreateLanguage() {
  const queryClient = useQueryClient();
  return useMutation({
    /**
     * Thực hiện `languageService.create` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `languageService.create`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (input: LanguageCreateInput) => languageService.create(input),
    /**
     * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
     */
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: languageKeys.all });
    },
  });
}
