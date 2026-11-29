"use client";

import { useTranslations } from "next-intl";
import { Controller } from "react-hook-form";

import { ChipListInput } from "@/shares/components/common/chip-list-input";
import { DateTimePicker } from "@/shares/components/common/date-time-picker";
import { Form } from "@/shares/components/common/form";
import { FormActions } from "@/shares/components/common/form-actions";
import { FormBackButton } from "@/shares/components/common/form-back-button";
import { FormField } from "@/shares/components/common/form-field";
import { FormSection } from "@/shares/components/common/form-section";
import { FormSubmitButton } from "@/shares/components/common/form-submit-button";
import { NumberInput } from "@/shares/components/common/number-input";
import { SelectField } from "@/shares/components/common/select-field";
import { Button } from "@/shares/components/ui/button";
import { Input } from "@/shares/components/ui/input";
import { Textarea } from "@/shares/components/ui/textarea";
import { Checkbox } from "@/shares/components/ui/checkbox";
import { TimePicker } from "@/shares/components/common/time-picker";
import { formatExplicitDate } from "@/shares/lib/date-time-format";

import { REMINDER_PRIORITIES, REMINDER_RECURRENCES } from "../../constants/defaults";
import { WORKSPACE_ROUTES } from "../../constants/routes";
import type { Reminder } from "../../types/reminder.types";
import { REMINDER_DAY_PRESETS, useReminderForm } from "./hooks/use-reminder-form";
import { ReminderTopicSelect } from "./reminder-topic-select";

/**
 * Form Tạo / Sửa Nhắc việc cá nhân (tái sử dụng cả trang riêng lẫn trong `FormDialog` trên Lịch).
 *
 * @param props - Nhắc việc (khi sửa), khóa form, ngày mặc định, callback lưu/hủy cho modal.
 * @returns Form Nhắc việc.
 */
export function ReminderForm({
  reminder,
  disabled = false,
  defaultDueDate,
  onSaved,
  onCancel,
}: {
  reminder?: Reminder;
  disabled?: boolean;
  defaultDueDate?: string;
  onSaved?: (item: Reminder) => void;
  onCancel?: () => void;
}) {
  const t = useTranslations("workspace.reminders");
  const tCommon = useTranslations("common.actions");
  const state = useReminderForm(reminder, { defaultDueDate, onSaved });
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

      <FormSection title={reminder ? t("editTitle") : t("createTitle")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <FormField control={form.control} name="title" label={t("fields.title")} required>
              {(field) => <Input {...field} disabled={locked} className="h-10" />}
            </FormField>
          </div>
          <FormField control={form.control} name="topicId" label={t("fields.topic")}>
            {(field) => (
              <ReminderTopicSelect
                id={field.id}
                value={field.value}
                onChange={field.onChange}
                disabled={locked}
                invalid={field["aria-invalid"]}
              />
            )}
          </FormField>
          <FormField control={form.control} name="priority" label={t("fields.priority")}>
            {(field) => (
              <SelectField
                id={field.id}
                value={field.value}
                onValueChange={field.onChange}
                disabled={locked}
                invalid={field["aria-invalid"]}
                options={REMINDER_PRIORITIES.map((p) => ({
                  value: p,
                  label: t(`priorities.${p}`),
                }))}
              />
            )}
          </FormField>
          <div className="sm:col-span-2">
            <FormField control={form.control} name="description" label={t("fields.description")}>
              {(field) => <Textarea {...field} disabled={locked} rows={3} />}
            </FormField>
          </div>
        </div>
      </FormSection>

      <FormSection title={t("scheduleSectionTitle")}>
        <div className="mb-4 space-y-4">
          <FormField control={form.control} name="calendarType" label={t("lunar.calendarType")}>
            {(field) => (
              <SelectField
                id={field.id}
                value={field.value}
                onValueChange={field.onChange}
                disabled={locked}
                options={[
                  { value: "SOLAR", label: t("lunar.solar") },
                  { value: "LUNAR", label: t("lunar.lunar") },
                ]}
              />
            )}
          </FormField>
          {state.isLunar ? (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <FormField control={form.control} name="lunarDay" label={t("lunar.day")} required>
                  {(field) => <Input {...field} type="number" min={1} max={30} disabled={locked} />}
                </FormField>
                <FormField
                  control={form.control}
                  name="lunarMonth"
                  label={t("lunar.month")}
                  required
                >
                  {(field) => <Input {...field} type="number" min={1} max={12} disabled={locked} />}
                </FormField>
                <FormField control={form.control} name="lunarYear" label={t("lunar.year")} required>
                  {(field) => (
                    <Input {...field} type="number" min={1900} max={2100} disabled={locked} />
                  )}
                </FormField>
              </div>
              <FormField
                control={form.control}
                name="lunarIsLeapMonth"
                label={t("lunar.leapMonth")}
              >
                {(field) => (
                  <div className="flex items-center">
                    <Checkbox
                      id={field.id}
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                      disabled={locked}
                    />
                  </div>
                )}
              </FormField>
              <p aria-live="polite" className="text-muted-foreground text-sm">
                {state.conversion.isFetching
                  ? t("lunar.converting")
                  : state.conversion.data
                    ? t("lunar.solarEquivalent", {
                        date: formatExplicitDate(state.conversion.data.dueDate),
                      })
                    : t("lunar.enterDate")}
              </p>
              {state.conversion.isError ? (
                <p role="alert" className="text-destructive text-sm">
                  {t("lunar.invalidDate")}
                </p>
              ) : null}
              <p className="text-muted-foreground text-sm">{t("lunar.recurrenceHint")}</p>
            </>
          ) : null}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
          <div className="sm:col-span-2 lg:col-span-6">
            {state.isLunar ? (
              <FormField control={form.control} name="dueTime" label={t("lunar.time")}>
                {(field) => (
                  <TimePicker value={field.value} onChange={field.onChange} disabled={locked} />
                )}
              </FormField>
            ) : (
              <FormField
                control={form.control}
                name="dueDate"
                label={t("fields.dueDateTime")}
                required
              >
                {(field) => (
                  <Controller
                    control={form.control}
                    name="dueTime"
                    render={({ field: timeField }) => (
                      <DateTimePicker
                        id={field.id}
                        dateValue={field.value}
                        timeValue={timeField.value}
                        onDateChange={field.onChange}
                        onTimeChange={timeField.onChange}
                        dateRequired
                        disabled={locked}
                        invalid={field["aria-invalid"]}
                      />
                    )}
                  />
                )}
              </FormField>
            )}
          </div>
          <div className="lg:col-span-3">
            <FormField
              control={form.control}
              name="notifyMinutesBefore"
              label={t("fields.notifyMinutesBefore")}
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
          </div>
          <div className="lg:col-span-3">
            <FormField control={form.control} name="recurrence" label={t("fields.recurrence")}>
              {(field) => (
                <SelectField
                  id={field.id}
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={locked}
                  invalid={field["aria-invalid"]}
                  options={REMINDER_RECURRENCES.map((r) => ({
                    value: r,
                    label: t(`recurrences.${r}`),
                  }))}
                />
              )}
            </FormField>
          </div>
          <div className="sm:col-span-2 lg:col-span-12">
            <FormField
              control={form.control}
              name="reminderDaysBefore"
              label={t("fields.reminderDaysBefore")}
              description={t("reminderDaysDesc")}
            >
              {(field) => (
                <ChipListInput
                  id={field.id}
                  values={field.value}
                  onChange={field.onChange}
                  parseItem={state.parseReminderDay}
                  sortItems={state.sortDaysDesc}
                  formatItem={(days) => t("reminderDayUnit", { days })}
                  presets={REMINDER_DAY_PRESETS.map((days) => ({
                    value: days,
                    label: t("reminderDayUnit", { days }),
                  }))}
                  placeholder={t("addReminderDayPlaceholder")}
                  addLabel={t("addReminderDay")}
                  tooltip={t("reminderDaysTooltip")}
                  emptyText={t("emptyReminderDays")}
                  disabled={locked}
                  maxLength={3}
                />
              )}
            </FormField>
          </div>
        </div>
      </FormSection>

      <FormActions>
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            {tCommon("cancel")}
          </Button>
        ) : (
          <FormBackButton href={WORKSPACE_ROUTES.reminders} />
        )}
        {disabled ? null : (
          <FormSubmitButton isSubmitting={state.isSubmitting}>{tCommon("save")}</FormSubmitButton>
        )}
      </FormActions>
    </Form>
  );
}
