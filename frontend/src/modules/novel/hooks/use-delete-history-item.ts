"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";

import { novelKeys } from "../constants/query-keys";
import { readingHistoryService } from "../services/reading-history.service";

/**
 * Hook xử lý xóa một mục lịch sử đọc cụ thể của người dùng.
 *
 * Tự động hiển thị toast và làm tươi cache danh sách lịch sử đọc khi hoàn tất.
 *
 * @returns Mutation object nhận `id` của bản ghi lịch sử cần xóa.
 */
export function useDeleteHistoryItem() {
  const queryClient = useQueryClient();
  const errorMessage = useApiErrorMessage();
  const t = useTranslations("novel.toast");

  return useMutation({
    /**
     * Thực hiện `readingHistoryService.deleteHistoryItem` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id: string) => readingHistoryService.deleteHistoryItem(id),
    /**
     * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
     */
    onSuccess: () => {
      toast.success(t("historyDeleted"));
      queryClient.invalidateQueries({ queryKey: novelKeys.readingHistory() });
    },
    /**
     * Chuyển lỗi thao tác thành trạng thái hoặc thông báo giao diện.
     *
     * @param error - Lỗi nhận được từ request hoặc bước xử lý trước.
     */
    onError: (error) => {
      toast.error(errorMessage(error));
    },
  });
}
