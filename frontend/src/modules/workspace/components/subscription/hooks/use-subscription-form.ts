"use client";

import { getSystemCalendarDate } from "@/shares/lib/system-date";

import type { InlineLookupEntry } from "@/shares/components/common/inline-lookup-select.types";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, type FormEvent } from "react";
import { useWatch } from "react-hook-form";

import { useRouter } from "@/i18n/navigation";
import { useCurrencyOptions } from "@/modules/system/hooks/use-currency-options";
import type { ChipItemParseResult } from "@/shares/components/common/hooks/use-chip-list-input";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { formatIsoDate } from "@/shares/lib/date-time-input";
import { useApiFieldErrors } from "@/shares/hooks/use-api-field-errors";
import { useActionLock } from "@/shares/hooks/use-action-lock";
import { useRecordForm } from "@/shares/hooks/use-record-form";

import { WORKSPACE_ROUTES } from "../../../constants/routes";
import { useSaveSubscription } from "../../../hooks/use-save-subscription";
import {
  SUBSCRIPTION_FORM_FIELDS,
  subscriptionSchema,
  type SubscriptionFormValues,
} from "../../../schemas/subscription.schema";
import type { Subscription, SubscriptionInput } from "../../../types/subscription.types";

/**
 * Ánh xạ bản ghi gói sang field form, tách FK danh mục khỏi snapshot tương thích.
 *
 * @param sub - Gói đã tải từ API.
 * @returns Nháp form với chuỗi số/ngày và các lựa chọn hiện tại.
 */
function toFormValues(sub: Subscription): SubscriptionFormValues {
  return {
    paymentMethodRefId: sub.paymentMethodRef?.id ?? "",
    providerRefId: sub.providerRef?.id ?? "",
    categoryRefId: sub.categoryRef?.id ?? "",
    name: sub.name,
    provider: sub.provider,
    category: sub.category,
    billingCycle: sub.billingCycle,
    customCycleDays: sub.customCycleDays !== null ? String(sub.customCycleDays) : "",
    anchorDay: sub.anchorDay ? String(sub.anchorDay) : "",
    amount: sub.amount ?? "",
    currencyId: sub.currencyId,
    exchangeRate: sub.exchangeRate ?? "",
    renewDate: sub.renewDate,
    autoRenew: sub.autoRenew,
    paymentMethod: sub.paymentMethod,
    manageUrl: sub.providerRef?.defaultManageUrl ?? sub.manageUrl,
    reminderDaysBefore: sub.reminderDaysBefore ?? [7, 3, 1],
    isActive: sub.isActive,
    notes: sub.notes,
  };
}

/**
 * Điều khiển form gói định kỳ, danh mục và lỗi API theo field đang hiển thị.
 *
 * @param subscription - Gói đang sửa; bỏ trống để tạo mới.
 * @returns Form, submit, callback danh mục, trạng thái tiền tệ/chu kỳ và bộ phân tích ngày nhắc.
 */
export function useSubscriptionForm(subscription?: Subscription) {
  const tValidation = useTranslations("workspace.validation");
  const router = useRouter();
  const save = useSaveSubscription(subscription?.id);
  const errorMessage = useApiErrorMessage();
  const fieldErrors = useApiFieldErrors();
  const runAction = useActionLock();
  const currencies = useCurrencyOptions();
  const baseCurrency = currencies.data?.find((c) => c.isBase);
  const schema = useMemo(() => subscriptionSchema(tValidation), [tValidation]);

  const empty: SubscriptionFormValues = {
    paymentMethodRefId: "",
    providerRefId: "",
    categoryRefId: "",
    name: "",
    provider: "",
    category: "HOSTING_VPS",
    billingCycle: "MONTHLY",
    customCycleDays: "",
    anchorDay: "",
    amount: "",
    currencyId: baseCurrency?.id ?? "",
    exchangeRate: "",
    renewDate: formatIsoDate(getSystemCalendarDate()),
    autoRenew: false,
    paymentMethod: "",
    manageUrl: "",
    reminderDaysBefore: [7, 3, 1],
    isActive: true,
    notes: "",
  };

  const form = useRecordForm<SubscriptionFormValues>({
    recordId: subscription?.id,
    resolver: zodResolver(schema),
    defaultValues: empty,
    values: subscription ? toFormValues(subscription) : undefined,
  });

  useEffect(() => {
    if (baseCurrency && !form.getValues("currencyId"))
      form.setValue("currencyId", baseCurrency.id, { shouldValidate: true });
  }, [baseCurrency, form]);

  const currencyId = useWatch({ control: form.control, name: "currencyId" });
  const billingCycle = useWatch({ control: form.control, name: "billingCycle" });
  const selectedCurrency = currencies.data?.find((c) => c.id === currencyId);

  const watchedReferences = useWatch({
    control: form.control,
    name: ["providerRefId", "categoryRefId", "paymentMethodRefId"],
  });
  const lookupRefIds = {
    provider: watchedReferences[0],
    category: watchedReferences[1],
    paymentMethod: watchedReferences[2],
  };
  /**
   * Chọn đồng thời FK/snapshot; đổi nhà cung cấp cũng cập nhật URL quản lý của lựa chọn.
   *
   * @param field - Field danh mục trong form.
   * @param entry - Bản ghi DB đã chọn, null để bỏ FK.
   * @param legacyValue - Snapshot tương thích trường nghiệp vụ cũ.
   */
  const selectLookup = (
    field: "provider" | "category" | "paymentMethod",
    entry: InlineLookupEntry | null,
    legacyValue: string,
  ) => {
    form.setValue(`${field}RefId`, entry?.id ?? "", { shouldDirty: true });
    form.setValue(field, legacyValue as SubscriptionFormValues[typeof field], {
      shouldDirty: true,
      shouldValidate: true,
    });
    if (field === "provider")
      form.setValue("manageUrl", entry?.defaultManageUrl ?? "", {
        shouldDirty: true,
        shouldValidate: true,
      });
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const input: SubscriptionInput = {
      paymentMethodRefId: values.paymentMethodRefId || null,
      providerRefId: values.providerRefId || null,
      categoryRefId: values.categoryRefId || null,
      name: values.name,
      provider: values.provider,
      category: values.category,
      billingCycle: values.billingCycle,
      customCycleDays:
        values.billingCycle === "CUSTOM_DAYS" && values.customCycleDays
          ? Number(values.customCycleDays)
          : null,
      anchorDay:
        !["WEEKLY", "CUSTOM_DAYS"].includes(values.billingCycle) && values.anchorDay
          ? Number(values.anchorDay)
          : null,
      amount: values.amount,
      currencyId: values.currencyId,
      exchangeRate: values.exchangeRate || null,
      renewDate: values.renewDate,
      autoRenew: values.autoRenew,
      paymentMethod: values.paymentMethod,
      manageUrl: values.manageUrl,
      reminderDaysBefore: values.reminderDaysBefore,
      isActive: values.isActive,
      notes: values.notes,
    };
    try {
      const saved = await save.mutateAsync(input);
      // Xác nhận snapshot server và bỏ dirty sau lưu, khác với refetch nền cần giữ nháp.
      if (subscription)
        form.reset(toFormValues(saved), { keepDirtyValues: false, keepDirty: false });
      if (!subscription) {
        router.push(WORKSPACE_ROUTES.subscriptionDetail(saved.id));
      }
    } catch (error) {
      const fields = fieldErrors(error);
      const matched = SUBSCRIPTION_FORM_FIELDS.filter((name) => fields[name]);
      for (const name of matched) {
        const visible =
          name === "providerRefId"
            ? "provider"
            : name === "categoryRefId"
              ? "category"
              : name === "paymentMethodRefId"
                ? "paymentMethod"
                : name;
        form.setError(visible, { message: fields[name] });
      }
      if (!matched.length) form.setError("root", { message: errorMessage(error) });
    }
  });

  return {
    /**
     * Kiểm chip số ngày nhắc trong giới hạn 0–365.
     *
     * @param raw - Chuỗi nhập chưa chuẩn hóa.
     * @returns Giá trị chip số nguyên chuẩn hóa hoặc thông báo lỗi theo locale.
     */
    parseReminderDay: (raw: string): ChipItemParseResult => {
      const day = Number(raw);
      return /^\d+$/.test(raw) && day >= 0 && day <= 365
        ? { value: String(day) }
        : { error: tValidation("subscriptionReminderDays") };
    },
    lookupRefIds,
    selectLookup,
    form,
    /**
     * Hủy submit HTML/lan form và khóa từ trước validate đến khi lưu/callback xong.
     *
     * @param event - Sự kiện submit tùy chọn của form gói.
     * @returns Promise hoàn tất lượt lưu, bỏ lần gửi trùng đang bận.
     */
    onSubmit: (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault();
      event?.stopPropagation();
      return runAction(() => onSubmit(event));
    },
    isSubmitting: save.isPending || form.formState.isSubmitting,
    usesAnchorDay: !["WEEKLY", "CUSTOM_DAYS"].includes(billingCycle),
    isCustomCycle: billingCycle === "CUSTOM_DAYS",
    isForeign: Boolean(selectedCurrency && !selectedCurrency.isBase),
    currencyOptions: (currencies.data ?? [])
      .filter((item) => item.isActive || item.id === subscription?.currencyId)
      .map((item) => ({ value: item.id, label: `${item.code} · ${item.name}` })),
  };
}
