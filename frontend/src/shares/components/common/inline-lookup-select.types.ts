import type { SelectOption } from "./select-field";

/** Phần dữ liệu chung của danh mục được quản lý ngay cạnh ô chọn. */
export type InlineLookupEntry = {
  id: string;
  name: string;
  isActive: boolean;
  semanticCode?: string;
  defaultManageUrl?: string;
  color?: string;
  canUpdate?: boolean;
  canDelete?: boolean;
  description?: string;
};

export type InlineLookupInput = {
  name: string;
  isActive: boolean;
  semanticCode: string;
  defaultManageUrl: string;
};

export type InlineLookupSelectProps = {
  id?: string;
  label: string;
  placeholder?: string;
  value: string;
  options: SelectOption[];
  selected?: InlineLookupEntry | null;
  entries: InlineLookupEntry[];
  onValueChange: (value: string) => void;
  onSave: (input: InlineLookupInput, id?: string) => Promise<InlineLookupEntry>;
  onDelete: (id: string) => Promise<void>;
  onSaved: (entry: InlineLookupEntry, editedId?: string) => void;
  onDeleted: (id: string) => void;
  replacementOptions?: SelectOption[];
  onReplace?: (sourceId: string, replacementId: string) => Promise<void>;
  onReplaced?: (sourceId: string, replacementId: string) => void;
  semanticOptions?: SelectOption[];
  defaultSemanticCode?: string;
  showManageUrl?: boolean;
  nameMaxLength?: number;
  disabled?: boolean;
  invalid?: boolean;
  isLoading?: boolean;
  loadError?: boolean;
  can: { read: boolean; create: boolean; update: boolean; delete: boolean };
};
