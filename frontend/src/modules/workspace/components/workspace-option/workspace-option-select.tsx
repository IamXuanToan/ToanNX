"use client";

import { InlineLookupSelect } from "@/shares/components/common/inline-lookup-select";
import type { WorkspaceOptionSelectProps } from "../../types/workspace-option.types";
import { useWorkspaceOptionSelect } from "./hooks/use-workspace-option-select";

/** Ô chọn WorkspaceOption dùng common CRUD và quyền riêng của danh mục. */
export function WorkspaceOptionSelect(props: WorkspaceOptionSelectProps) {
  const state = useWorkspaceOptionSelect(props);
  return <InlineLookupSelect {...state} />;
}
