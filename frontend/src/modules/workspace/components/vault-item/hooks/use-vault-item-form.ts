"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, type FormEvent } from "react";
import { useWatch } from "react-hook-form";
import type { InlineLookupEntry } from "@/shares/components/common/inline-lookup-select.types";

import { useRouter } from "@/i18n/navigation";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { useApiFieldErrors } from "@/shares/hooks/use-api-field-errors";
import { useActionLock } from "@/shares/hooks/use-action-lock";
import { useRecordForm } from "@/shares/hooks/use-record-form";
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

/**
 * Nạp metadata két sắt và luôn để bí mật nhập mới trống.
 *
 * @param item - Bản ghi API chỉ chứa mặt nạ bí mật.
 * @returns Field form và FK danh mục; không sao chép mặt nạ vào ô bí mật.
 */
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

/**
 * Điều khiển form két sắt, giữ nháp khi tải lại và chỉ gửi secret khi người dùng nhập mới.
 *
 * @param item - Mục đang sửa; bỏ trống khi tạo mới.
 * @returns Form có khóa submit, trạng thái lưu và lựa chọn danh mục dùng chung.
 */
export function useVaultItemForm(item?: VaultItem) {
  const tValidation = useTranslations("workspace.validation");
  const router = useRouter();
  const save = useSaveVaultItem(item?.id);
  const errorMessage = useApiErrorMessage();
  const fieldErrors = useApiFieldErrors();
  const runAction = useActionLock();
  const isCreate = !item;
  const canReadOptions = usePermission(WORKSPACE_OPTION_PERMISSIONS.read);
  const options = useWorkspaceOptions({ kind: "VAULT_CATEGORY" }, canReadOptions);
  const schema = useMemo(() => vaultItemSchema(tValidation, isCreate), [tValidation, isCreate]);

  const form = useRecordForm<VaultItemFormValues>({
    recordId: item?.id,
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
  /**
   * Chọn FK danh mục và mã nghiệp vụ, đánh dấu dirty nhưng giữ bí mật đang nhập.
   *
   * @param _field - Tên field category để thống nhất callback danh mục.
   * @param entry - Mục DB đã chọn; null khi bỏ liên kết.
   * @param legacyValue - Mã ngữ nghĩa tương ứng của danh mục.
   */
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
        form.reset(toFormValues(saved), { keepDirtyValues: false, keepDirty: false });
      }
    } catch (error) {
      const fields = fieldErrors(error);
      const matched = VAULT_ITEM_FORM_FIELDS.filter((name) => fields[name]);
      for (const name of matched) {
        form.setError(name === "categoryRefId" ? "category" : name, { message: fields[name] });
      }
      if (!matched.length) form.setError("root", { message: errorMessage(error) });
    }
  });

  return {
    form,
    /**
     * Chặn submit HTML/lan form trước khóa đồng bộ, gồm validate và callback lưu.
     *
     * @param event - Sự kiện submit tùy chọn.
     * @returns Promise xử lý một lượt lưu; bỏ lần gọi trùng đang bận.
     */
    onSubmit: (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault();
      event?.stopPropagation();
      return runAction(() => onSubmit(event));
    },
    isSubmitting: save.isPending || form.formState.isSubmitting,
    isCreate,
    lookupRefIds,
    selectLookup,
  };
}
