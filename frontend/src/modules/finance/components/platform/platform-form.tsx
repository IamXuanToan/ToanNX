"use client";

import { useTranslations } from "next-intl";
import { Controller } from "react-hook-form";

import { AppTooltip } from "@/shares/components/common/app-tooltip";

import { ChoiceList } from "@/shares/components/common/choice-list";
import { ColorInput } from "@/shares/components/common/color-input";
import { Form } from "@/shares/components/common/form";
import { FormActions } from "@/shares/components/common/form-actions";
import { FormBackButton } from "@/shares/components/common/form-back-button";
import { FormField } from "@/shares/components/common/form-field";
import { FormLayout } from "@/shares/components/common/form-layout";
import { FormSection } from "@/shares/components/common/form-section";
import { FormSubmitButton } from "@/shares/components/common/form-submit-button";
import { SelectField } from "@/shares/components/common/select-field";
import { SlugInput } from "@/shares/components/common/slug-input";
import { Badge } from "@/shares/components/ui/badge";
import { Button } from "@/shares/components/ui/button";
import { Input } from "@/shares/components/ui/input";
import { Textarea } from "@/shares/components/ui/textarea";

import { PLATFORM_COLOR_PRESETS } from "../../constants/chart-colors";
import { useFinanceRoutes } from "../../hooks/use-finance-routes";
import type { Platform } from "../../types/platform.types";
import { usePlatformForm } from "./hooks/use-platform-form";
import { PlatformRulesDialog } from "./platform-rules-dialog";

/**
 * Form nền tảng (một form cho tạo, sửa, xem) kèm nút `+` (`Alt+R`) mở dialog Quy tắc phân loại.
 *
 * @param props - Nền tảng (khi sửa), khóa sửa & cờ quyền quản lý quy tắc phân loại.
 * @param props.platform - Nền tảng hiện tại cần chọn hoặc chỉnh sửa.
 * @param props.disabled - Cờ khóa tương tác của control. Mặc định `false`.
 * @param props.canReadRules - Cờ quyền `canReadRules` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.canCreateRule - Cờ quyền `canCreateRule` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.canUpdateRule - Cờ quyền `canUpdateRule` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.canDeleteRule - Cờ quyền `canDeleteRule` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.onSaved - Callback: đồng bộ dữ liệu và đóng trạng thái chỉnh sửa sau khi lưu thành công.
 * @param props.onCancel - Callback: hủy thao tác hiện tại và khôi phục trạng thái giao diện liên quan.
 * @param props.ownerId - Khóa chính chủ sở hữu được dùng làm bộ lọc hoặc dữ liệu thao tác.
 * @param props.onPendingChange - Callback cho tương tác `onPendingChange`, do component cha cung cấp.
 * @returns Form và Dialog quy tắc phân loại.
 */
export function PlatformForm({
  platform,
  disabled = false,
  canReadRules = false,
  canCreateRule = false,
  canUpdateRule = false,
  canDeleteRule = false,
  onSaved,
  onCancel,
  ownerId,
  onPendingChange,
}: {
  platform?: Platform;
  disabled?: boolean;
  canReadRules?: boolean;
  canCreateRule?: boolean;
  canUpdateRule?: boolean;
  canDeleteRule?: boolean;
  onSaved?: (platform: Platform) => void;
  onCancel?: () => void;
  ownerId?: string;
  onPendingChange?: (pending: boolean) => void;
}) {
  const t = useTranslations("finance.platforms");
  const tCommon = useTranslations("common.actions");
  const routes = useFinanceRoutes();
  const {
    form,
    onSubmit,
    isSubmitting,
    currencyOptions,
    platformName,
    rulesDialogOpen,
    setRulesDialogOpen,
    draftRules,
    setDraftRules,
    rulesCount,
  } = usePlatformForm(platform, canReadRules, { onSaved, ownerId, onPendingChange });
  const locked = disabled || isSubmitting;
  const rootError = form.formState.errors.root?.message;

  const information = (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField control={form.control} name="name" label={t("fields.name")} required>
          {(field) => (
            <Input
              {...field}
              maxLength={150}
              disabled={disabled}
              readOnly={isSubmitting}
              autoFocus={!platform}
            />
          )}
        </FormField>
        <FormField control={form.control} name="code" label={t("fields.code")} required>
          {(field) => <SlugInput {...field} disabled={disabled} readOnly={isSubmitting} />}
        </FormField>
        <FormField
          control={form.control}
          name="defaultCurrencyId"
          label={t("fields.defaultCurrency")}
          description={t("fields.defaultCurrencyHint")}
          required
        >
          {(field) => (
            <SelectField
              id={field.id}
              options={currencyOptions}
              value={field.value}
              onValueChange={field.onChange}
              disabled={locked}
              invalid={field["aria-invalid"]}
            />
          )}
        </FormField>
        <FormField
          control={form.control}
          name="color"
          label={t("fields.color")}
          description={t("fields.colorHint")}
        >
          {(field) => (
            <div className="space-y-2">
              <ColorInput
                value={field.value}
                onChange={field.onChange}
                pickerLabel={t("fields.color")}
                disabled={locked}
                invalid={Boolean(field["aria-invalid"])}
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {PLATFORM_COLOR_PRESETS.map((preset) => (
                  <AppTooltip key={preset} content={preset}>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-xs"
                      disabled={locked}
                      aria-label={t("fields.colorPreset", { color: preset })}
                      aria-pressed={field.value.toLowerCase() === preset.toLowerCase()}
                      onClick={() => field.onChange(preset)}
                      className="size-10 rounded-full p-0"
                      style={{ backgroundColor: preset }}
                    />
                  </AppTooltip>
                ))}
              </div>
            </div>
          )}
        </FormField>
      </div>
      <>
        <FormField control={form.control} name="note" label={t("fields.note")}>
          {(field) => <Textarea {...field} rows={3} disabled={disabled} readOnly={isSubmitting} />}
        </FormField>
        <Controller
          control={form.control}
          name="isActive"
          render={({ field }) => (
            <ChoiceList
              control="switch"
              items={[{ value: "isActive", label: t("fields.isActive") }]}
              value={field.value ? ["isActive"] : []}
              onToggle={(_, checked) => field.onChange(checked)}
              disabled={locked}
              aria-label={t("fields.isActive")}
            />
          )}
        />
      </>
    </>
  );

  return (
    <>
      <Form
        onSubmit={(event) => {
          event.stopPropagation();
          void onSubmit(event);
        }}
        className="space-y-6"
      >
        {rootError ? (
          <p role="alert" className="text-destructive text-sm">
            {rootError}
          </p>
        ) : null}
        <FormLayout>
          <FormSection title={t("sections.info")}>{information}</FormSection>

          {canReadRules ? (
            <FormSection title={t("sections.rulesShortcut")}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium">{t("rulesShortcutTitle")}</p>
                    <Badge variant="secondary" className="tabular-nums">
                      {platform
                        ? t("rulesCountBadge", { count: rulesCount })
                        : t("draftRulesCount", { count: rulesCount })}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground text-xs">{t("rulesShortcutHint")}</p>
                </div>
                <PlatformRulesDialog
                  disabled={locked}
                  open={rulesDialogOpen}
                  onOpenChange={setRulesDialogOpen}
                  platformId={platform?.id}
                  platformName={platformName}
                  draftRules={draftRules}
                  onDraftRulesChange={setDraftRules}
                  canCreate={canCreateRule}
                  canUpdate={canUpdateRule}
                  canDelete={canDeleteRule}
                />
              </div>
            </FormSection>
          ) : null}
        </FormLayout>
        <FormActions start={form.formState.isDirty ? tCommon("unsaved") : undefined}>
          {onCancel ? (
            <Button type="button" variant="outline" onClick={onCancel}>
              {tCommon("cancel")}
            </Button>
          ) : (
            <FormBackButton href={routes.platforms} />
          )}
          {disabled ? null : (
            <FormSubmitButton
              isSubmitting={isSubmitting}
              disabled={Boolean(platform) && !form.formState.isDirty}
            >
              {platform ? tCommon("save") : tCommon("create")}
            </FormSubmitButton>
          )}
        </FormActions>
      </Form>
    </>
  );
}
