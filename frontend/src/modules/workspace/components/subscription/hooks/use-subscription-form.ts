"use client";

import type { InlineLookupEntry } from "@/shares/components/common/inline-lookup-select.types";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";

import { useRouter } from "@/i18n/navigation";
import { useCurrencyOptions } from "@/modules/system/hooks/use-currency-options";
import type { ChipItemParseResult } from "@/shares/components/common/hooks/use-chip-list-input";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { formatIsoDate } from "@/shares/lib/date-time-input";
import { isApiError } from "@/shares/lib/api/api-error";
import { keysToCamel } from "@/shares/lib/api/case-conversion";

import { WORKSPACE_ROUTES } from "../../../constants/routes";
import { useSaveSubscription } from "../../../hooks/use-save-subscription";
import {
  SUBSCRIPTION_FORM_FIELDS,
  subscriptionSchema,
  type SubscriptionFormValues,
} from "../../../schemas/subscription.schema";
import type { Subscription, SubscriptionInput } from "../../../types/subscription.types";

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
    exchangeRate: sub.exchangeRate && Number(sub.exchangeRate) !== 1 ? sub.exchangeRate : "",
    renewDate: sub.renewDate,
    autoRenew: sub.autoRenew,
    paymentMethod: sub.paymentMethod,
    manageUrl: sub.providerRef?.defaultManageUrl ?? sub.manageUrl,
    reminderDaysBefore: sub.reminderDaysBefore ?? [7, 3, 1],
    isActive: sub.isActive,
    notes: sub.notes,
  };
}

/** @param subscription - Dịch vụ đang sửa. @returns State form Dịch vụ định kỳ. */
export function useSubscriptionForm(subscription?: Subscription) {
  const tValidation = useTranslations("workspace.validation");
  const router = useRouter();
  const save = useSaveSubscription(subscription?.id);
  const errorMessage = useApiErrorMessage();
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
    renewDate: formatIsoDate(new Date()),
    autoRenew: false,
    paymentMethod: "",
    manageUrl: "",
    reminderDaysBefore: [7, 3, 1],
    isActive: true,
    notes: "",
  };

  const form = useForm<SubscriptionFormValues>({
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
      if (!subscription) {
        router.push(WORKSPACE_ROUTES.subscriptionDetail(saved.id));
      }
    } catch (error) {
      const fields = isApiError(error)
        ? keysToCamel<Record<string, string>>(error.fieldErrors())
        : {};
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
    parseReminderDay: (raw: string): ChipItemParseResult => {
      const day = Number(raw);
      return /^\d+$/.test(raw) && day >= 0 && day <= 365
        ? { value: String(day) }
        : { error: tValidation("subscriptionReminderDays") };
    },
    lookupRefIds,
    selectLookup,
    form,
    onSubmit,
    isSubmitting: save.isPending,
    usesAnchorDay: !["WEEKLY", "CUSTOM_DAYS"].includes(billingCycle),
    isCustomCycle: billingCycle === "CUSTOM_DAYS",
    isForeign: Boolean(selectedCurrency && !selectedCurrency.isBase),
    currencyOptions: (currencies.data ?? [])
      .filter((item) => item.isActive || item.id === subscription?.currencyId)
      .map((item) => ({ value: item.id, label: `${item.code} · ${item.name}` })),
  };
}
