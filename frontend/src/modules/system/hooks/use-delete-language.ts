import { useMutation, useQueryClient } from "@tanstack/react-query";

import { languageKeys } from "../constants/query-keys";
import { languageService } from "../services/language.service";

/**
 * Xóa mềm một ngôn ngữ phụ khỏi danh mục.
 *
 * @returns Mutation xóa ngôn ngữ.
 */
export function useDeleteLanguage() {
  const queryClient = useQueryClient();
  return useMutation({
    /**
     * Thực hiện `languageService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id: string) => languageService.delete(id),
    /**
     * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
     */
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: languageKeys.all });
    },
  });
}
