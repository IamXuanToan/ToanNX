"use client";

import { usePermission } from "@/modules/system/hooks/use-permission";
import type {
  InlineLookupEntry,
  InlineLookupInput,
  InlineLookupSelectProps,
} from "@/shares/components/common/inline-lookup-select.types";
import { useSubscriptionProviders } from "../../../hooks/use-subscription-providers";
import { useSaveSubscriptionProvider } from "../../../hooks/use-save-subscription-provider";
import { useReplaceSubscriptionProvider } from "../../../hooks/use-replace-subscription-provider";
import { useDeleteSubscriptionProvider } from "../../../hooks/use-delete-subscription-provider";
import { SUBSCRIPTION_PROVIDER_PERMISSIONS } from "../../../permissions/subscription-provider-permission";
import type {
  SubscriptionProviderInput,
  SubscriptionProviderSelectProps,
} from "../../../types/subscription-provider.types";

/** Ghép danh mục cá nhân với enum/chuỗi legacy, không tự tạo danh mục từ dữ liệu cũ. */
export function useSubscriptionProviderSelect(
  props: SubscriptionProviderSelectProps,
): InlineLookupSelectProps {
  const canRead = usePermission(SUBSCRIPTION_PROVIDER_PERMISSIONS.read);
  const canCreate = usePermission(SUBSCRIPTION_PROVIDER_PERMISSIONS.create);
  const canUpdate = usePermission(SUBSCRIPTION_PROVIDER_PERMISSIONS.update);
  const canDelete = usePermission(SUBSCRIPTION_PROVIDER_PERMISSIONS.delete);
  const query = useSubscriptionProviders({ ordering: "sort_order,name" }, canRead);
  const save = useSaveSubscriptionProvider();
  const remove = useDeleteSubscriptionProvider();
  const replace = useReplaceSubscriptionProvider();
  const entries = [...(query.data ?? [])];
  if (props.currentReference && !entries.some((entry) => entry.id === props.currentReference!.id))
    entries.push(props.currentReference);
  const selected = entries.find((entry) =>
    props.referenceId
      ? entry.id === props.referenceId
      : props.legacyValue !== "" && entry.name === props.legacyValue,
  );
  const legacyOptions = props.legacyOptions ?? [];
  const fallbackOptions = legacyOptions.map((option) => ({
    ...option,
    value: `legacy:${option.value}`,
  }));
  if (
    props.legacyValue &&
    !selected &&
    !legacyOptions.some((option) => option.value === props.legacyValue)
  )
    fallbackOptions.push({ value: `legacy:${props.legacyValue}`, label: props.legacyValue || "—" });
  const options = [
    ...fallbackOptions,
    ...entries.map((entry) => ({
      value: `ref:${entry.id}`,
      label: entry.name,
      description: entry.defaultManageUrl,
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
    value: selected ? `ref:${selected.id}` : props.legacyValue ? `legacy:${props.legacyValue}` : "",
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
    semanticOptions: undefined,
    defaultSemanticCode: legacyOptions.some((entry) => entry.value === "OTHER")
      ? "OTHER"
      : props.legacyValue,
    showManageUrl: true,
    onValueChange: (value) => {
      if (value.startsWith("ref:")) {
        const entry = entries.find((entry) => entry.id === value.slice(4));
        if (entry) choose(entry);
      } else props.onSelectionChange(null, value.slice(7));
    },
    onSave: async (input: InlineLookupInput, id?: string) => {
      const payload = id
        ? { name: input.name, isActive: input.isActive, defaultManageUrl: input.defaultManageUrl }
        : {
            name: input.name,
            isActive: input.isActive,
            defaultManageUrl: input.defaultManageUrl,
          };
      return save.mutateAsync({ id, input: payload as SubscriptionProviderInput });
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
