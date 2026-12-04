"use client";

import { useTranslations } from "next-intl";
import { WorkspaceOptionSelect } from "../workspace-option/workspace-option-select";

import { Form } from "@/shares/components/common/form";
import { FormActions } from "@/shares/components/common/form-actions";
import { FormBackButton } from "@/shares/components/common/form-back-button";
import { FormField } from "@/shares/components/common/form-field";
import { FormLayout } from "@/shares/components/common/form-layout";
import { FormSection } from "@/shares/components/common/form-section";
import { FormSubmitButton } from "@/shares/components/common/form-submit-button";
import { PasswordInput } from "@/shares/components/common/password-input";
import { TagsInput } from "@/shares/components/common/tags-input";
import { Input } from "@/shares/components/ui/input";
import { Textarea } from "@/shares/components/ui/textarea";

import { VAULT_CATEGORIES } from "../../constants/defaults";
import { WORKSPACE_ROUTES } from "../../constants/routes";
import type { VaultItem } from "../../types/vault-item.types";
import { useVaultItemForm } from "./hooks/use-vault-item-form";

/**
 * Form Tạo / Sửa mục Két sắt bí mật (mã hóa Fernet trên máy chủ).
 * Khi chỉnh sửa, bỏ trống ô bí mật để giữ nguyên giá trị đang lưu.
 *
 * @param props - Mục Két sắt (khi sửa) và trạng thái chỉ xem/khóa.
 * @param props.item - Bản ghi hoặc lựa chọn đang được xử lý.
 * @param props.disabled - Cờ khóa tương tác của control. Mặc định `false`.
 * @returns Form mục Két sắt.
 */
export function VaultItemForm({
  item,
  disabled = false,
}: {
  item?: VaultItem;
  disabled?: boolean;
}) {
  const t = useTranslations("workspace.vault");
  const tCommon = useTranslations("common.actions");
  const state = useVaultItemForm(item);
  const { form } = state;
  const locked = disabled || state.isSubmitting;
  const rootError = form.formState.errors.root?.message;

  return (
    <Form onSubmit={state.onSubmit} className="space-y-6">
      {rootError ? (
        <p role="alert" className="text-destructive text-sm">
          {rootError}
        </p>
      ) : null}

      <FormLayout
        aside={
          <FormSection title={t("organizationSection")}>
            <div className="space-y-4">
              <FormField control={form.control} name="category" label={t("fields.category")}>
                {(field) => (
                  <WorkspaceOptionSelect
                    id={field.id}
                    label={t("fields.category")}
                    kind="VAULT_CATEGORY"
                    referenceId={state.lookupRefIds.category}
                    legacyValue={field.value}
                    currentReference={item?.categoryRef}
                    ownerId={item?.ownerId}
                    legacyOptions={VAULT_CATEGORIES.map((value) => ({
                      value,
                      label: t(`categories.${value}`),
                    }))}
                    disabled={locked}
                    invalid={field["aria-invalid"]}
                    onSelectionChange={(entry, value) =>
                      state.selectLookup("category", entry, value)
                    }
                  />
                )}
              </FormField>
              <FormField control={form.control} name="tags" label={t("fields.tags")}>
                {(field) => (
                  <TagsInput
                    id={field.id}
                    value={field.value}
                    onChange={field.onChange}
                    disabled={locked}
                    invalid={field["aria-invalid"]}
                    maxLength={50}
                  />
                )}
              </FormField>
              <FormField
                control={form.control}
                name="notes"
                label={t("fields.notes")}
                description={t("notesHint")}
              >
                {(field) => <Textarea {...field} disabled={locked} maxLength={2000} rows={4} />}
              </FormField>
            </div>
          </FormSection>
        }
      >
        <FormSection title={t("informationSection")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <FormField control={form.control} name="title" label={t("fields.title")} required>
                {(field) => <Input {...field} disabled={locked} maxLength={200} className="h-10" />}
              </FormField>
            </div>
            <div className="sm:col-span-2">
              <FormField control={form.control} name="username" label={t("fields.username")}>
                {(field) => (
                  <Input
                    {...field}
                    disabled={locked}
                    autoComplete="off"
                    maxLength={200}
                    className="h-10"
                  />
                )}
              </FormField>
            </div>
            <div className="sm:col-span-2">
              <FormField
                control={form.control}
                name="secret"
                label={t("fields.secret")}
                required={state.isCreate}
                description={state.isCreate ? t("secretCreateHint") : t("secretKeepHint")}
              >
                {(field) => (
                  <PasswordInput
                    {...field}
                    disabled={locked}
                    autoComplete="new-password"
                    maxLength={10000}
                    className="h-10"
                  />
                )}
              </FormField>
            </div>
            <div className="sm:col-span-2">
              <FormField control={form.control} name="url" label={t("fields.url")}>
                {(field) => (
                  <Input
                    {...field}
                    disabled={locked}
                    inputMode="url"
                    autoCapitalize="none"
                    maxLength={500}
                    className="h-10"
                  />
                )}
              </FormField>
            </div>
          </div>
        </FormSection>
      </FormLayout>

      <FormActions>
        <FormBackButton href={WORKSPACE_ROUTES.vault} />
        {disabled ? null : (
          <FormSubmitButton isSubmitting={state.isSubmitting}>{tCommon("save")}</FormSubmitButton>
        )}
      </FormActions>
    </Form>
  );
}
