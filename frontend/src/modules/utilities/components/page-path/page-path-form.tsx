"use client";

import { useTranslations } from "next-intl";
import { Controller } from "react-hook-form";

import { ChoiceList } from "@/shares/components/common/choice-list";
import { Form } from "@/shares/components/common/form";
import { FormField } from "@/shares/components/common/form-field";
import { FormActions } from "@/shares/components/common/form-actions";
import { FormBackButton } from "@/shares/components/common/form-back-button";
import { FormSection } from "@/shares/components/common/form-section";
import { FormSubmitButton } from "@/shares/components/common/form-submit-button";
import { FormLayout } from "@/shares/components/common/form-layout";
import { NumberInput } from "@/shares/components/common/number-input";
import { Button } from "@/shares/components/ui/button";
import { Input } from "@/shares/components/ui/input";
import { Textarea } from "@/shares/components/ui/textarea";

import { UTILITIES_ROUTES } from "../../constants/routes";
import type { PagePath } from "../../types/page-path.types";
import { usePagePathForm } from "./hooks/use-page-path-form";

/**
 * Form đường dẫn giữa — **một form** cho trang riêng (`FormPage`) và dialog tạo/sửa nhanh (`FormDialog`).
 *
 * @param props - Đường dẫn (khi sửa), khoá sửa, callback sau lưu và hủy (dialog).
 * @param props.path - Đường dẫn hoặc khóa truy cập tới dữ liệu cần xử lý.
 * @param props.disabled - Cờ khóa tương tác của control. Mặc định `false`.
 * @param props.onSaved - Callback: đồng bộ dữ liệu và đóng trạng thái chỉnh sửa sau khi lưu thành công.
 * @param props.onCancel - Callback: hủy thao tác hiện tại và khôi phục trạng thái giao diện liên quan.
 * @param props.onPendingChange - Callback cho tương tác `onPendingChange`, do component cha cung cấp.
 * @returns Form.
 */
export function PagePathForm({
  path,
  disabled = false,
  onSaved,
  onCancel,
  onPendingChange,
}: {
  path?: PagePath;
  disabled?: boolean;
  onSaved?: (path: PagePath) => unknown;
  onCancel?: () => void;
  onPendingChange?: (pending: boolean) => void;
}) {
  const t = useTranslations("utilities.customPages.paths");
  const tCommon = useTranslations("common.actions");
  const tStatus = useTranslations("common.status");
  const { form, onSubmit, isSubmitting } = usePagePathForm({ path, onSaved, onPendingChange });
  const locked = disabled || isSubmitting;
  const rootError = form.formState.errors.root?.message;

  return (
    <Form onSubmit={onSubmit} className="space-y-6">
      {rootError ? (
        <p role="alert" className="text-destructive text-sm">
          {rootError}
        </p>
      ) : null}
      <FormLayout
        aside={
          <FormSection title={t("sections.status")}>
            <Controller
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <ChoiceList
                  control="switch"
                  items={[
                    {
                      value: "isActive",
                      label: tStatus("active"),
                      description: t("fields.isActiveHint"),
                    },
                  ]}
                  value={field.value ? ["isActive"] : []}
                  onToggle={(_, checked) => field.onChange(checked)}
                  disabled={locked}
                  aria-label={t("sections.status")}
                />
              )}
            />
            <FormField control={form.control} name="position" label={t("fields.position")}>
              {(field) => (
                <NumberInput
                  {...field}
                  value={field.value}
                  onChange={(value) => field.onChange(value === "" ? 0 : value)}
                  min={0}
                  integer
                  disabled={locked}
                />
              )}
            </FormField>
          </FormSection>
        }
      >
        <FormSection title={t("sections.info")}>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="segment"
              label={t("fields.segment")}
              description={path ? t("fields.segmentChangeHint") : t("fields.segmentHint")}
              required
            >
              {(field) => (
                <Input
                  {...field}
                  maxLength={32}
                  placeholder="qr"
                  disabled={disabled}
                  readOnly={isSubmitting}
                  autoFocus={!path}
                />
              )}
            </FormField>
            <FormField control={form.control} name="name" label={t("fields.name")} required>
              {(field) => (
                <Input {...field} maxLength={100} disabled={disabled} readOnly={isSubmitting} />
              )}
            </FormField>
          </div>
          <FormField control={form.control} name="description" label={t("fields.description")}>
            {(field) => (
              <Textarea
                {...field}
                rows={2}
                maxLength={300}
                disabled={disabled}
                readOnly={isSubmitting}
              />
            )}
          </FormField>
        </FormSection>
      </FormLayout>
      <FormActions start={form.formState.isDirty ? tCommon("unsaved") : undefined}>
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            {tCommon("cancel")}
          </Button>
        ) : (
          <FormBackButton href={UTILITIES_ROUTES.pagePaths} />
        )}
        {disabled ? null : (
          <FormSubmitButton
            isSubmitting={isSubmitting}
            disabled={Boolean(path) && !form.formState.isDirty}
          >
            {path ? tCommon("save") : tCommon("create")}
          </FormSubmitButton>
        )}
      </FormActions>
    </Form>
  );
}
