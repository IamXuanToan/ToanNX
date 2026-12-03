import { useMutation, useQueryClient } from "@tanstack/react-query";

import { languageKeys } from "../constants/query-keys";
import { languageService } from "../services/language.service";
import type { LanguageUpdateInput } from "../types/language.types";

/**
 * Cập nhật thông tin ngôn ngữ hệ thống.
 *
 * @returns Mutation cập nhật ngôn ngữ.
 */
export function useUpdateLanguage() {
  const queryClient = useQueryClient();
  return useMutation({
    /**
     * Thực hiện `languageService.update` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `id`, `input`.
     * @param options.id - Khóa chính bản ghi cần thao tác.
     * @param options.input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `languageService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: ({ id, input }: { id: string; input: LanguageUpdateInput }) =>
      languageService.update(id, input),
    /**
     * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
     *
     * @param _data - Kết quả mutation mà callback này không sử dụng trực tiếp.
     * @param options - Các tham số của thao tác, gồm `id`.
     * @param options.id - Khóa chính bản ghi cần thao tác.
     */
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: languageKeys.all });
      queryClient.invalidateQueries({ queryKey: languageKeys.detail(id) });
    },
  });
}
