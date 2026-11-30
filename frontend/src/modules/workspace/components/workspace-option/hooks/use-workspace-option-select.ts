"use client";

import { usePermission } from "@/modules/system/hooks/use-permission";
import type {
  InlineLookupEntry,
  InlineLookupInput,
  InlineLookupSelectProps,
} from "@/shares/components/common/inline-lookup-select.types";
import { useWorkspaceOptions } from "../../../hooks/use-workspace-options";
import { useSaveWorkspaceOption } from "../../../hooks/use-save-workspace-option";
import { useReplaceWorkspaceOption } from "../../../hooks/use-replace-workspace-option";
import { useDeleteWorkspaceOption } from "../../../hooks/use-delete-workspace-option";
import { WORKSPACE_OPTION_PERMISSIONS } from "../../../permissions/workspace-option-permission";
import type {
  WorkspaceOptionInput,
  WorkspaceOptionSelectProps,
} from "../../../types/workspace-option.types";

/** Danh mục chọn chỉ lấy từ DB; enum chỉ dùng ánh xạ nghiệp vụ, snapshot cũ chỉ là nhãn giữ chỗ. */
export function useWorkspaceOptionSelect(
  props: WorkspaceOptionSelectProps,
): InlineLookupSelectProps {
  const canRead = usePermission(WORKSPACE_OPTION_PERMISSIONS.read);
  const canCreate = usePermission(WORKSPACE_OPTION_PERMISSIONS.create);
  const canUpdate = usePermission(WORKSPACE_OPTION_PERMISSIONS.update);
  const canDelete = usePermission(WORKSPACE_OPTION_PERMISSIONS.delete);
  const query = useWorkspaceOptions({ kind: props.kind, ordering: "sort_order,name" }, canRead);
  const save = useSaveWorkspaceOption();
  const remove = useDeleteWorkspaceOption();
  const replace = useReplaceWorkspaceOption();
  const entries = [...(query.data ?? [])];
  if (props.currentReference && !entries.some((entry) => entry.id === props.currentReference!.id))
    entries.push(props.currentReference);
  const selected = entries.find((entry) =>
    props.referenceId
      ? entry.id === props.referenceId
      : props.legacyValue !== "" && (entry.semanticCode || entry.name) === props.legacyValue,
  );
  const legacyOptions = props.legacyOptions ?? [];
  const options = entries.map((entry) => ({
    value: `ref:${entry.id}`,
    label: entry.name,
    disabled: !entry.isActive && entry.id !== props.referenceId,
  }));
  const choose = (entry: InlineLookupEntry) => {
    if (entry.isActive || entry.id === props.referenceId)
      props.onSelectionChange(entry, entry.semanticCode || entry.name);
  };
  return {
    id: props.id,
    label: props.label,
    nameMaxLength: props.nameMaxLength,
    value: selected ? `ref:${selected.id}` : "",
    placeholder: props.legacyValue
      ? (legacyOptions.find((option) => option.value === props.legacyValue)?.label ??
        props.legacyValue)
      : undefined,
    options,
    selected,
    entries,
    disabled: props.disabled,
    invalid: props.invalid,
    isLoading: query.isLoading && canRead,
    loadError: query.isError,
    can: {
      read: canRead,
      create: canCreate,
      update: canUpdate,
      delete: canDelete,
    },
    semanticOptions: legacyOptions,
    defaultSemanticCode:
      legacyOptions.length === 0
        ? ""
        : legacyOptions.some((entry) => entry.value === "OTHER")
          ? "OTHER"
          : (legacyOptions.find((option) => option.value === props.legacyValue)?.value ??
            legacyOptions[0]?.value ??
            ""),
    showManageUrl: false,
    onValueChange: (value) => {
      if (value.startsWith("ref:")) {
        const entry = entries.find((entry) => entry.id === value.slice(4));
        if (entry) choose(entry);
      }
    },
    onSave: async (input: InlineLookupInput, id?: string) => {
      const payload = id
        ? { name: input.name, isActive: input.isActive }
        : {
            name: input.name,
            isActive: input.isActive,
            kind: props.kind,
            semanticCode: input.semanticCode,
          };
      return save.mutateAsync({ id, input: payload as WorkspaceOptionInput });
    },
    replacementOptions: entries
      .filter((entry) => entry.isActive)
      .map((entry) => ({ value: entry.id, label: entry.name })),
    onReplace: async (sourceId, replacementId) => {
      await replace.mutateAsync({ id: sourceId, replacementId });
    },
    onReplaced: (sourceId, id) => {
      if (sourceId !== props.referenceId) return;
      const entry = entries.find((entry) => entry.id === id);
      if (entry) choose(entry);
    },
    onDelete: (id) => remove.mutateAsync(id),
    onSaved: (entry, editedId) => {
      if (!editedId || editedId === selected?.id) choose(entry);
    },
    onDeleted: (id) => {
      if (id === props.referenceId || id === selected?.id) props.onSelectionChange(null, "");
    },
  };
}
