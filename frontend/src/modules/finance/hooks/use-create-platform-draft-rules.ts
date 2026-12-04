"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { classificationRuleService } from "../services/classification-rule.service";
import type { DraftClassificationRule } from "../types/classification-rule.types";

/**
 * Lưu tuần tự các nháp sau khi nền tảng được tạo; báo tiến độ để retry không lặp phần đã lưu.
 *
 * @returns Mutation không toast riêng, caller giữ lỗi tổng và các nháp chưa lưu.
 */
export function useCreatePlatformDraftRules() {
  return useResourceMutation<
    { platformId: string; drafts: DraftClassificationRule[]; onCreated?: (id: string) => void },
    void
  >({
    /**
     * Gửi từng quy tắc và thông báo riêng UUID nháp đã hoàn thành.
     *
     * @param input - UUID nền tảng, tập nháp chưa lưu và callback nhận localId đã lưu.
     * @param input.platformId - Khóa chính nền tảng thu nhập liên quan.
     * @param input.drafts - Các phần tử nháp đang được chỉnh sửa.
     * @param input.onCreated - Callback cho tương tác `onCreated`, do component cha cung cấp.
     * @returns Promise hoàn tất toàn bộ; API lỗi được truyền cho caller giữ phần còn lại.
     * @throws ApiError Khi một request lưu quy tắc thất bại; dừng trước nháp kế tiếp.
     */
    mutationFn: async ({ platformId, drafts, onCreated }) => {
      for (const draft of drafts) {
        await classificationRuleService.create({
          name: draft.name,
          platformId,
          pattern: draft.pattern,
          priority: draft.priority,
          isActive: draft.isActive,
        });
        onCreated?.(draft.localId);
      }
    },
    invalidate: [financeKeys.all],
    success: false,
    toastError: false,
  });
}
