"use client";

import { useTranslations } from "next-intl";
import { ExternalLink } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/shares/components/ui/button";
import { WorkspaceOptionSelect } from "../workspace-option/workspace-option-select";
import { SubscriptionProviderSelect } from "../subscription-provider/subscription-provider-select";
import { Controller } from "react-hook-form";

import { DaySelect } from "@/shares/components/common/day-select";
import { ChipListInput } from "@/shares/components/common/chip-list-input";
import { DatePicker } from "@/shares/components/common/date-picker";
import { Form } from "@/shares/components/common/form";
import { FormActions } from "@/shares/components/common/form-actions";
import { FormBackButton } from "@/shares/components/common/form-back-button";
import { FormField } from "@/shares/components/common/form-field";
import { FormSection } from "@/shares/components/common/form-section";
import { FormSubmitButton } from "@/shares/components/common/form-submit-button";
import { NumberInput } from "@/shares/components/common/number-input";
import { SelectField } from "@/shares/components/common/select-field";
import { Checkbox } from "@/shares/components/ui/checkbox";
import { Input } from "@/shares/components/ui/input";
import { Label } from "@/shares/components/ui/label";
import { Textarea } from "@/shares/components/ui/textarea";

import { BILLING_CYCLES, SUBSCRIPTION_CATEGORIES } from "../../constants/defaults";
import { WORKSPACE_ROUTES } from "../../constants/routes";
import type { Subscription } from "../../types/subscription.types";
import { useSubscriptionForm } from "./hooks/use-subscription-form";

/**
 * Form Tạo / Sửa Dịch vụ định kỳ (chu kỳ, ngày gia hạn, nguyên tệ + tỷ giá, auto-renew).
 *
 * @param props - Bản ghi dịch vụ (khi sửa) và trạng thái chỉ xem/khóa.
 * @param props.subscription - Dữ liệu gói định kỳ được cung cấp cho phần hiển thị.
 * @param props.disabled - Cờ khóa tương tác của control. Mặc định `false`.
 * @returns Form Dịch vụ định kỳ.
 */
export function SubscriptionForm({
  subscription,
  disabled = false,
}: {
  subscription?: Subscription;
  disabled?: boolean;
}) {
  const t = useTranslations("workspace.subscriptions");
  const tCommon = useTranslations("common.actions");
  const state = useSubscriptionForm(subscription);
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

      <FormSection title={t("sections.general")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField control={form.control} name="name" label={t("fields.name")} required>
              {(field) => <Input {...field} disabled={locked} className="h-10" />}
            </FormField>
          </div>
          <FormField control={form.control} name="provider" label={t("fields.provider")}>
            {(field) => (
              <SubscriptionProviderSelect
                id={field.id}
                label={t("fields.provider")}
                referenceId={state.lookupRefIds.provider}
                legacyValue={field.value}
                currentReference={subscription?.providerRef}
                ownerId={subscription?.ownerId}
                disabled={locked}
                invalid={field["aria-invalid"]}
                onSelectionChange={(entry, value) => state.selectLookup("provider", entry, value)}
              />
            )}
          </FormField>
          <FormField control={form.control} name="category" label={t("fields.category")}>
            {(field) => (
              <WorkspaceOptionSelect
                id={field.id}
                label={t("fields.category")}
                kind="SUBSCRIPTION_CATEGORY"
                referenceId={state.lookupRefIds.category}
                legacyValue={field.value}
                currentReference={subscription?.categoryRef}
                ownerId={subscription?.ownerId}
                legacyOptions={SUBSCRIPTION_CATEGORIES.map((value) => ({
                  value,
                  label: t(`categories.${value}`),
                }))}
                disabled={locked}
                invalid={field["aria-invalid"]}
                onSelectionChange={(entry, value) => state.selectLookup("category", entry, value)}
              />
            )}
          </FormField>
          <div className="sm:col-span-2">
            <FormField
              control={form.control}
              name="manageUrl"
              label={t("fields.manageUrl")}
              description={t("hints.manageUrl")}
            >
              {(field) => (
                <div className="flex min-w-0 items-center gap-2">
                  <Input {...field} disabled className="h-10 min-w-0 flex-1" />
                  {/^https?:\/\//i.test(field.value) ? (
                    <Button asChild type="button" variant="outline" className="shrink-0">
                      <Link href={field.value as never} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="size-4" aria-hidden />
                        {t("openManageUrl")}
                      </Link>
                    </Button>
                  ) : (
                    <Button type="button" variant="outline" disabled className="shrink-0">
                      <ExternalLink className="size-4" aria-hidden />
                      {t("openManageUrl")}
                    </Button>
                  )}
                </div>
              )}
            </FormField>
          </div>
          <div className="sm:col-span-2">
            <FormField control={form.control} name="notes" label={t("fields.notes")}>
              {(field) => <Textarea {...field} disabled={locked} rows={3} />}
            </FormField>
          </div>
        </div>
      </FormSection>

      <FormSection title={t("sections.billing")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField control={form.control} name="billingCycle" label={t("fields.billingCycle")}>
            {(field) => (
              <SelectField
                id={field.id}
                value={field.value}
                onValueChange={field.onChange}
                disabled={locked}
                invalid={field["aria-invalid"]}
                options={BILLING_CYCLES.map((c) => ({ value: c, label: t(`cycles.${c}`) }))}
              />
            )}
          </FormField>
          {state.isCustomCycle ? (
            <FormField
              control={form.control}
              name="customCycleDays"
              label={t("fields.customCycleDays")}
              required
            >
              {(field) => (
                <NumberInput
                  {...field}
                  integer
                  onChange={(val) => field.onChange(val === "" ? "" : String(val))}
                  disabled={locked}
                  className="h-10"
                />
              )}
            </FormField>
          ) : null}
          {state.usesAnchorDay ? (
            <FormField
              control={form.control}
              name="anchorDay"
              label={t("fields.anchorDay")}
              description={t("hints.anchorDay")}
            >
              {(field) => (
                <DaySelect
                  id={field.id}
                  value={field.value}
                  onChange={(value) => field.onChange(String(value))}
                  onClear={() => field.onChange("")}
                  emptyLabel={t("anchorFromRenewDate")}
                  disabled={locked}
                  invalid={field["aria-invalid"]}
                />
              )}
            </FormField>
          ) : null}
          <FormField control={form.control} name="renewDate" label={t("fields.renewDate")} required>
            {(field) => (
              <DatePicker
                id={field.id}
                value={field.value}
                onChange={field.onChange}
                disabled={locked}
                invalid={field["aria-invalid"]}
              />
            )}
          </FormField>
          <FormField control={form.control} name="amount" label={t("fields.amount")} required>
            {(field) => (
              <NumberInput
                {...field}
                onStringChange={field.onChange}
                disabled={locked}
                className="h-10"
              />
            )}
          </FormField>
          <FormField
            control={form.control}
            name="currencyId"
            label={t("fields.currencyId")}
            required
          >
            {(field) => (
              <SelectField
                id={field.id}
                value={field.value}
                onValueChange={field.onChange}
                disabled={locked}
                searchable
                invalid={field["aria-invalid"]}
                options={state.currencyOptions}
              />
            )}
          </FormField>
          {state.isForeign ? (
            <FormField control={form.control} name="exchangeRate" label={t("fields.exchangeRate")}>
              {(field) => (
                <NumberInput
                  {...field}
                  onStringChange={field.onChange}
                  disabled={locked}
                  className="h-10"
                />
              )}
            </FormField>
          ) : null}
          <FormField control={form.control} name="paymentMethod" label={t("fields.paymentMethod")}>
            {(field) => (
              <WorkspaceOptionSelect
                id={field.id}
                label={t("fields.paymentMethod")}
                kind="PAYMENT_METHOD"
                referenceId={state.lookupRefIds.paymentMethod}
                legacyValue={field.value}
                currentReference={subscription?.paymentMethodRef}
                disabled={locked}
                invalid={field["aria-invalid"]}
                onSelectionChange={(entry, value) =>
                  state.selectLookup("paymentMethod", entry, value)
                }
              />
            )}
          </FormField>
          <div className="sm:col-span-2">
            <FormField
              control={form.control}
              name="reminderDaysBefore"
              label={t("fields.reminderDaysBefore")}
              description={t("hints.reminderDaysBefore")}
            >
              {(field) => (
                <ChipListInput
                  id={field.id}
                  values={field.value.map(String)}
                  onChange={(items) => field.onChange(items.map(Number))}
                  parseItem={state.parseReminderDay}
                  disabled={locked}
                  maxLength={3}
                />
              )}
            </FormField>
          </div>
          <div className="grid gap-5 pt-2 sm:col-span-2">
            <div className="flex items-start gap-2">
              <Controller
                control={form.control}
                name="autoRenew"
                render={({ field }) => (
                  <Checkbox
                    id="sub-auto-renew"
                    aria-describedby="sub-auto-renew-hint"
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                    disabled={locked}
                  />
                )}
              />
              <div className="space-y-1">
                <Label htmlFor="sub-auto-renew">{t("fields.autoRenew")}</Label>
                <p id="sub-auto-renew-hint" className="text-muted-foreground text-sm">
                  {t("hints.autoRenew")}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Controller
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <Checkbox
                    id="sub-is-active"
                    aria-describedby="sub-is-active-hint"
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                    disabled={locked}
                  />
                )}
              />
              <div className="space-y-1">
                <Label htmlFor="sub-is-active">{t("fields.isActive")}</Label>
                <p id="sub-is-active-hint" className="text-muted-foreground text-sm">
                  {t("hints.isActive")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </FormSection>

      <FormActions>
        <FormBackButton href={WORKSPACE_ROUTES.subscriptions} />
        {disabled ? null : (
          <FormSubmitButton isSubmitting={state.isSubmitting}>{tCommon("save")}</FormSubmitButton>
        )}
      </FormActions>
    </Form>
  );
}
