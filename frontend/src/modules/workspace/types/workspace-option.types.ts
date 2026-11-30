import type { ApiModel } from "@/shares/types/api-schema";
import type { ListParams } from "@/shares/types/api.types";

/** Danh mục dùng chung có API contract sinh từ backend. */
export type WorkspaceOption = ApiModel<"WorkspaceOptionResponse">;
export type WorkspaceOptionInput = ApiModel<"WorkspaceOptionCreateValidateRequest">;
export type WorkspaceOptionPatch = ApiModel<"PatchedWorkspaceOptionUpdateValidateRequest">;
export type WorkspaceOptionFilters = ListParams & {
  owner?: string;
  isActive?: boolean;
  kind?: string;
};

/** Props ô chọn kèm thao tác CRUD tại chỗ. */
export type WorkspaceOptionSelectProps = {
  id?: string;
  label: string;
  referenceId?: string;
  legacyValue: string;
  ownerId?: string;
  currentReference?: WorkspaceOption | null;
  legacyOptions?: import("@/shares/components/common/select-field").SelectOption[];
  disabled?: boolean;
  invalid?: boolean;
  nameMaxLength?: number;
  onSelectionChange: (
    entry: import("@/shares/components/common/inline-lookup-select.types").InlineLookupEntry | null,
    legacyValue: string,
  ) => void;
  kind: WorkspaceOption["kind"];
};
