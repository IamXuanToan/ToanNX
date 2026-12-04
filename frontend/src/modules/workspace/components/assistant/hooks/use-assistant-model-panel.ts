"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { workspaceKeys } from "../../../constants/query-keys";
import { assistantModelService } from "../../../services/assistant-model.service";
import type {
  AssistantModelConfig,
  AssistantModelConfigInput,
} from "../../../types/assistant-model.types";

/**
 * Quản lý catalog/routing; dữ liệu refetch không ghi đè nháp đang chỉnh.
 * @returns Truy vấn, nháp lựa chọn và thao tác sync/lưu/đổi thứ tự dự phòng.
 */
export function useAssistantModelPanel() {
  const query = useQuery({
    queryKey: workspaceKeys.assistantModels.all,
    queryFn: ({ signal }) => assistantModelService.get(signal),
  });
  const [draft, setDraft] = useState<AssistantModelConfigInput | null>(null);
  const values = draft ?? {
    primaryModel: query.data?.primaryModel ?? "",
    fallbackModels: query.data?.fallbackModels ?? [],
    freeOnly: query.data?.freeOnly ?? true,
    timeoutSeconds: query.data?.timeoutSeconds ?? 90,
  };
  const sync = useResourceMutation<void, AssistantModelConfig>({
    mutationFn: () => assistantModelService.sync(),
    invalidate: [workspaceKeys.assistantModels.all],
  });
  const save = useResourceMutation<AssistantModelConfigInput, AssistantModelConfig>({
    mutationFn: (input) => assistantModelService.update(input),
    invalidate: [workspaceKeys.all],
    onSuccess: () => setDraft(null),
  });
  /**
   * Chỉnh một phần nháp, chỉ lưu DB khi bấm Lưu.
   * @param patch - Các trường routing người dùng vừa thay đổi.
   */
  const change = (patch: Partial<AssistantModelConfigInput>) => setDraft({ ...values, ...patch });
  /**
   * Di chuyển model dự phòng, không tự sort theo tên hoặc gói.
   * @param index - Vị trí model trong chuỗi hiện tại.
   * @param direction - Hướng lên hoặc xuống một vị trí.
   */
  const move = (index: number, direction: number) => {
    const next = [...values.fallbackModels];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    change({ fallbackModels: next });
  };
  return { query, values, change, move, sync, save };
}
