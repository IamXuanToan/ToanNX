"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { InlineLookupEntry } from "@/shares/components/common/inline-lookup-select.types";

import { useRouter } from "@/i18n/navigation";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { isApiError } from "@/shares/lib/api/api-error";
import { keysToCamel } from "@/shares/lib/api/case-conversion";
import { usePermission } from "@/modules/system/hooks/use-permission";
import { useWorkspaceOptions } from "../../../hooks/use-workspace-options";
import { WORKSPACE_OPTION_PERMISSIONS } from "../../../permissions/workspace-option-permission";

import { WORKSPACE_ROUTES } from "../../../constants/routes";
import { useSaveVaultItem } from "../../../hooks/use-save-vault-item";
import {
  VAULT_ITEM_FORM_FIELDS,
  vaultItemSchema,
  type VaultItemFormValues,
} from "../../../schemas/vault-item.schema";
import type { VaultItem } from "../../../types/vault-item.types";

function toFormValues(item: VaultItem): VaultItemFormValues {
  return {
    title: item.title,
    categoryRefId: item.categoryRef?.id ?? "",
    category: item.category,
    username: item.username,
    secret: "",
    url: item.url,
    notes: item.notes,
    tags: item.tags ?? [],
  };
}

/** @param item - Mục Két sắt đang sửa. @returns Form Két sắt bí mật. */
export function useVaultItemForm(item?: VaultItem) {
  const tValidation = useTranslations("workspace.validation");
  const router = useRouter();
  const save = useSaveVaultItem(item?.id);
  const errorMessage = useApiErrorMessage();
  const isCreate = !item;
  const canReadOptions = usePermission(WORKSPACE_OPTION_PERMISSIONS.read);
  const options = useWorkspaceOptions({ kind: "VAULT_CATEGORY" }, canReadOptions);
  const schema = useMemo(() => vaultItemSchema(tValidation, isCreate), [tValidation, isCreate]);

  const form = useForm<VaultItemFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      categoryRefId: "",
      title: "",
      category: "ACCOUNT",
      username: "",
      secret: "",
      url: "",
      notes: "",
      tags: [],
    },
    values: item ? toFormValues(item) : undefined,
  });

  useEffect(() => {
    if (item || form.getValues("categoryRefId") || form.getFieldState("category").isDirty) return;
    const entry = options.data?.find(
      (option) => option.isActive && option.semanticCode === form.getValues("category"),
    );
    if (entry) form.setValue("categoryRefId", entry.id);
  }, [item, options.data, form]);

  const categoryReference = useWatch({ control: form.control, name: "categoryRefId" });
  const lookupRefIds = { category: categoryReference };
  const selectLookup = (
    _field: "category",
    entry: InlineLookupEntry | null,
    legacyValue: string,
  ) => {
    form.setValue("categoryRefId", entry?.id ?? "", { shouldDirty: true });
    form.setValue("category", legacyValue as VaultItemFormValues["category"], {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const saved = await save.mutateAsync(
        isCreate
          ? {
              title: values.title,
              category: values.category,
              categoryRefId: values.categoryRefId || null,
              username: values.username,
              secret: values.secret,
              url: values.url,
              notes: values.notes,
              tags: values.tags,
            }
          : {
              title: values.title,
              category: values.category,
              categoryRefId: values.categoryRefId || null,
              username: values.username,
              ...(values.secret ? { secret: values.secret } : {}),
              url: values.url,
              notes: values.notes,
              tags: values.tags,
            },
      );
      if (isCreate) {
        router.push(WORKSPACE_ROUTES.vaultDetail(saved.id));
      } else {
        form.setValue("secret", "");
      }
    } catch (error) {
      const fields = isApiError(error)
        ? keysToCamel<Record<string, string>>(error.fieldErrors())
        : {};
      const matched = VAULT_ITEM_FORM_FIELDS.filter((name) => fields[name]);
      for (const name of matched) {
        form.setError(name === "categoryRefId" ? "category" : name, { message: fields[name] });
      }
      if (!matched.length) form.setError("root", { message: errorMessage(error) });
    }
  });

  return { form, onSubmit, isSubmitting: save.isPending, isCreate, lookupRefIds, selectLookup };
}
