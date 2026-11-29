"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { workspaceKeys } from "../constants/query-keys";
import { workspaceOptionService } from "../services/workspace-option.service";
import type {
  WorkspaceOption,
  WorkspaceOptionInput,
  WorkspaceOptionPatch,
} from "../types/workspace-option.types";

/** Ghi danh mục, chỉ invalidate trong module liên quan. */
export function useSaveWorkspaceOption() {
  return useResourceMutation<
    { id?: string; input: WorkspaceOptionInput | WorkspaceOptionPatch },
    WorkspaceOption
  >({
    mutationFn: ({ id, input }) =>
      id
        ? workspaceOptionService.update(id, input)
        : workspaceOptionService.create(input as WorkspaceOptionInput),
    invalidate: [workspaceKeys.all],
    toastError: false,
  });
}
