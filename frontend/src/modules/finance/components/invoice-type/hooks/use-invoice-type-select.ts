"use client";

import { usePermission } from "@/modules/system/hooks/use-permission";
import type {
  InlineLookupEntry,
  InlineLookupInput,
  InlineLookupSelectProps,
} from "@/shares/components/common/inline-lookup-select.types";
import { useInvoiceTypes } from "../../../hooks/use-invoice-types";
import { useSaveInvoiceType } from "../../../hooks/use-save-invoice-type";
import { useReplaceInvoiceType } from "../../../hooks/use-replace-invoice-type";
import { useDeleteInvoiceType } from "../../../hooks/use-delete-invoice-type";
import { INVOICE_TYPE_PERMISSIONS } from "../../../permissions/invoice-type-permission";
import type { InvoiceTypeInput, InvoiceTypeSelectProps } from "../../../types/invoice-type.types";

/** Ghép danh mục cá nhân với enum/chuỗi legacy, không tự tạo danh mục từ dữ liệu cũ. */
export function useInvoiceTypeSelect(props: InvoiceTypeSelectProps): InlineLookupSelectProps {
  const canRead = usePermission(INVOICE_TYPE_PERMISSIONS.read);
  const canCreate = usePermission(INVOICE_TYPE_PERMISSIONS.create);
  const canUpdate = usePermission(INVOICE_TYPE_PERMISSIONS.update);
  const canDelete = usePermission(INVOICE_TYPE_PERMISSIONS.delete);
  const query = useInvoiceTypes({ ordering: "sort_order,name" }, canRead);
  const save = useSaveInvoiceType();
  const remove = useDeleteInvoiceType();
  const replace = useReplaceInvoiceType();
  const entries = [...(query.data ?? [])];
  if (props.currentReference && !entries.some((entry) => entry.id === props.currentReference!.id))
    entries.push(props.currentReference);
  const selected = entries.find((entry) => entry.id === props.referenceId);
  const legacyOptions = props.legacyOptions ?? [];
  const fallbackOptions = legacyOptions.map((option) => ({
    ...option,
    value: `legacy:${option.value}`,
  }));
  if (!legacyOptions.some((option) => option.value === props.legacyValue))
    fallbackOptions.push({ value: `legacy:${props.legacyValue}`, label: props.legacyValue || "—" });
  const options = [
    ...fallbackOptions,
    ...entries.map((entry) => ({
      value: `ref:${entry.id}`,
      label: entry.name,
      disabled: !entry.isActive && entry.id !== props.referenceId,
    })),
  ];
  const choose = (entry: InlineLookupEntry) => {
    if (entry.isActive || entry.id === props.referenceId)
      props.onSelectionChange(entry, entry.semanticCode ?? entry.name);
  };
  return {
    id: props.id,
    nameMaxLength: 150,
    label: props.label,
    value: props.referenceId ? `ref:${props.referenceId}` : `legacy:${props.legacyValue}`,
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
    defaultSemanticCode: legacyOptions.some((entry) => entry.value === "OTHER")
      ? "OTHER"
      : props.legacyValue,
    showManageUrl: false,
    onValueChange: (value) => {
      if (value.startsWith("ref:")) {
        const entry = entries.find((entry) => entry.id === value.slice(4));
        if (entry) choose(entry);
      } else props.onSelectionChange(null, value.slice(7));
    },
    onSave: async (input: InlineLookupInput, id?: string) => {
      const payload = id
        ? { name: input.name, isActive: input.isActive }
        : {
            name: input.name,
            isActive: input.isActive,
            semanticCode: input.semanticCode as InvoiceTypeInput["semanticCode"],
          };
      return save.mutateAsync({ id, input: payload as InvoiceTypeInput });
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
      if (!editedId || editedId === props.referenceId) choose(entry);
    },
    onDeleted: (id) => {
      if (id === props.referenceId) props.onSelectionChange(null, props.legacyValue);
    },
  };
}
