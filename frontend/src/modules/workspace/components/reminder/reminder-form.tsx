"use client";

import { useTranslations } from "next-intl";
import { Controller } from "react-hook-form";

import { ChipListInput } from "@/shares/components/common/chip-list-input";
import { DaySelect } from "@/shares/components/common/day-select";
import { MonthSelect } from "@/shares/components/common/month-select";
import { YearSelect } from "@/shares/components/common/year-select";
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
import { TimePicker } from "@/shares/components/common/time-picker";
import { formatExplicitDate } from "@/shares/lib/date-time-format";

import {
  REMINDER_DAY_PRESETS,
  REMINDER_PRIORITIES,
  REMINDER_RECURRENCES,
} from "../../constants/defaults";
import { WORKSPACE_ROUTES } from "../../constants/routes";
import type { Reminder } from "../../types/reminder.types";
import { useReminderForm } from "./hooks/use-reminder-form";
import { ReminderTopicSelect } from "./reminder-topic-select";

/**
 * Form Tạo / Sửa Nhắc việc cá nhân (tái sử dụng cả trang riêng lẫn trong `FormDialog` trên Lịch).
 *
 * @param props - Nhắc việc (khi sửa), khóa form, ngày mặc định, callback lưu/hủy cho modal.
 * @param props.reminder - Dữ liệu nhắc việc được cung cấp cho phần hiển thị.
 * @param props.disabled - Cờ khóa tương tác của control. Mặc định `false`.
 * @param props.defaultDueDate - Ngày đến hạn được điền sẵn khi tạo nhắc việc.
 * @param props.onSaved - Callback: đồng bộ dữ liệu và đóng trạng thái chỉnh sửa sau khi lưu thành công.
 * @param props.onCancel - Callback: hủy thao tác hiện tại và khôi phục trạng thái giao diện liên quan.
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
    <Form onSubmit={state.onSubmit} aria-busy={state.isSubmitting} className="space-y-6">
      {rootError ? (
        <p role="alert" className="text-destructive text-sm">
          {rootError}
        </p>
      ) : null}

      <FormSection title={reminder ? t("editTitle") : t("createTitle")}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="lg:col-span-2">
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
          <div className="lg:col-span-2">
            <FormField control={form.control} name="description" label={t("fields.description")}>
              {(field) => <Textarea {...field} disabled={locked} rows={3} />}
            </FormField>
          </div>
        </div>
      </FormSection>

      <FormSection title={t("scheduleSectionTitle")}>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
          <div className="min-w-0 space-y-4 xl:col-span-3">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            {state.isLunar ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="w-32">
                    <FormField
                      control={form.control}
                      name="lunarDay"
                      label={t("lunar.day")}
                      required
                    >
                      {(field) => (
                        <DaySelect
                          id={field.id}
                          value={field.value}
                          onChange={(value) => field.onChange(String(value))}
                          maxDay={30}
                          disabled={locked}
                          invalid={field["aria-invalid"]}
                        />
                      )}
                    </FormField>
                  </div>
                  {!state.isMonthly ? (
                    <div className="w-32">
                      <FormField
                        control={form.control}
                        name="lunarMonth"
                        label={t("lunar.month")}
                        required
                      >
                        {(field) => (
                          <MonthSelect
                            id={field.id}
                            value={field.value}
                            onChange={(value) => field.onChange(String(value))}
                            disabled={locked}
                            invalid={field["aria-invalid"]}
                          />
                        )}
                      </FormField>
                    </div>
                  ) : null}
                  {!state.isMonthly && !state.isYearly ? (
                    <div className="w-28">
                      <FormField
                        control={form.control}
                        name="lunarYear"
                        label={t("lunar.year")}
                        required
                      >
                        {(field) => (
                          <YearSelect
                            id={field.id}
                            value={field.value}
                            onChange={(value) => field.onChange(String(value))}
                            minYear={1900}
                            maxYear={2100}
                            disabled={locked}
                          />
                        )}
                      </FormField>
                    </div>
                  ) : null}
                  <div className="w-40">
                    <FormField control={form.control} name="dueTime" label={t("lunar.time")}>
                      {(field) => (
                        <TimePicker
                          id={field.id}
                          value={field.value}
                          onChange={field.onChange}
                          disabled={locked}
                          className="w-full"
                        />
                      )}
                    </FormField>
                  </div>
                </div>
                {state.isMonthly || state.isYearly ? (
                  <p className="text-muted-foreground text-sm text-pretty">
                    {t(state.isMonthly ? "lunar.monthlyHint" : "lunar.yearlyHint")}
                  </p>
                ) : null}
                <div aria-live="polite">
                  {state.conversion.isError ? (
                    <p role="alert" className="text-destructive text-sm">
                      {t("lunar.invalidDate")}
                    </p>
                  ) : state.conversion.isFetching ? (
                    <p className="text-muted-foreground text-sm">{t("lunar.converting")}</p>
                  ) : state.conversion.data ? (
                    <p className="text-sm font-medium">
                      {t(
                        state.isMonthly || state.isYearly
                          ? "lunar.nextOccurrence"
                          : "lunar.solarEquivalent",
                        { date: formatExplicitDate(state.conversion.data.dueDate) },
                      )}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : (
              <FormField
                control={form.control}
                name="dueDate"
                label={t("fields.dueDateTime")}
                required
              >
                {(field) => (
                  <div className="max-w-80">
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
                  </div>
                )}
              </FormField>
            )}
          </div>
          <div className="min-w-0 space-y-4 xl:col-span-2 xl:border-l xl:pl-6">
            <div className="w-40">
              <FormField
                control={form.control}
                name="notifyMinutesBefore"
                label={t("fields.notifyMinutesBefore")}
              >
                {(field) => (
                  <NumberInput
                    {...field}
                    integer
                    placeholder="0"
                    onChange={(val) => field.onChange(val === "" ? "" : String(val))}
                    disabled={locked}
                    className="h-10"
                  />
                )}
              </FormField>
            </div>
            <FormField
              control={form.control}
              name="reminderDaysBefore"
              label={t("fields.reminderDaysBefore")}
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
                  tooltip={t("reminderDaysTooltip")}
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
          <Button type="button" variant="outline" onClick={onCancel} disabled={state.isSubmitting}>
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
