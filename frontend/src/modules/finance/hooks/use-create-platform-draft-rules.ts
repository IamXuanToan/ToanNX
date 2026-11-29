"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { financeKeys } from "../constants/query-keys";
import { classificationRuleService } from "../services/classification-rule.service";
import type { DraftClassificationRule } from "../types/classification-rule.types";

/** Lưu các quy tắc nháp sau khi nền tảng được tạo, giữ lời gọi service tại hook module. */
export function useCreatePlatformDraftRules() {
  return useResourceMutation<
    { platformId: string; drafts: DraftClassificationRule[]; onCreated?: (id: string) => void },
    void
  >({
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
