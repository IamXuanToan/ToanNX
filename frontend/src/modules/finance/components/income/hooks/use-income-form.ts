"use client";

import { getSystemCalendarDate, parseSystemDateTime } from "@/shares/lib/system-date";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";

import { useRouter } from "@/i18n/navigation";
import { useCurrencyOptions } from "@/modules/system/hooks/use-currency-options";
import { useExchangeRateResolve } from "@/modules/system/hooks/use-exchange-rate-resolve";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { useApiFieldErrors } from "@/shares/hooks/use-api-field-errors";
import { formatDateTimeLocal } from "@/shares/lib/date-time-input";

import { useFinanceRoutes } from "../../../hooks/use-finance-routes";
import { usePlatformOptions } from "../../../hooks/use-platform-options";
import { usePlatformTaxRateResolve } from "../../../hooks/use-platform-tax-rate-resolve";
import { useSaveIncome } from "../../../hooks/use-save-income";
import { toVnd } from "../../../lib/currency";
import { grossAmount, withheldTax } from "../../../lib/tax";
import {
  INCOME_FORM_FIELDS,
  incomeSchema,
  type IncomeFormValues,
} from "../../../schemas/income.schema";
import type { Income, IncomeInput } from "../../../types/income.types";

/**
 * Ánh xạ thu nhập sang form, giữ chuỗi Decimal và đổi thời điểm sang ô giờ địa phương.
 *
 * @param income - Giao dịch đã tải từ API.
 * @returns Giá trị form theo lựa chọn tiền tệ, tỷ giá và thuế hiện có.
 */
function fromIncome(income: Income): IncomeFormValues {
  return {
    receivedAt: formatDateTimeLocal(getSystemCalendarDate(new Date(income.receivedAt))),
    platformId: income.platformId ?? "",
    currencyId: income.currencyId,
    originalAmount: income.originalAmount ?? "",
    rateSource: income.rateSource === "MANUAL" ? "MANUAL" : "API",
    exchangeRate: income.exchangeRate ?? "",
    content: income.content,
    note: income.note,
    isTaxManual: income.isTaxManual,
    taxWithheld: income.taxWithheld,
    taxRate: income.taxRate ?? "0",
    taxAmount: income.taxAmount ?? "",
  };
}

/**
 * State form giao dịch (nhập tay = sửa). Xem trước ngay VNĐ (tỷ giá tự động/tay) và khấu trừ theo mốc của
 * nền tảng ngày nhận; số chính thức do BE tính. Giao dịch SePay đã có số tiền thì khóa VNĐ (chỉ ghi thêm
 * số ngoại tệ gốc).
 *
 * @param income - Giao dịch đang sửa.
 * @returns Form, submit, lựa chọn, xem trước.
 */
export function useIncomeForm(income?: Income) {
  const t = useTranslations("finance.validation");
  const router = useRouter();
  const routes = useFinanceRoutes();
  const save = useSaveIncome(income?.id);
  const errorMessage = useApiErrorMessage();
  const fieldErrors = useApiFieldErrors();
  const currencies = useCurrencyOptions();
  const platforms = usePlatformOptions();
  const base = currencies.data?.find((currency) => currency.isBase);
  const sepayLocked = income?.source === "SEPAY" && income.amountStatus === "OK";
  const schema = useMemo(
    () => incomeSchema(t, { baseCurrencyId: base?.id, amountOptional: sepayLocked }),
    [t, base?.id, sepayLocked],
  );
  const empty: IncomeFormValues = {
    receivedAt: formatDateTimeLocal(getSystemCalendarDate()),
    platformId: "",
    currencyId: base?.id ?? "",
    originalAmount: "",
    rateSource: "API",
    exchangeRate: "",
    content: "",
    note: "",
    isTaxManual: false,
    taxWithheld: false,
    taxRate: "0",
    taxAmount: "",
  };
  const form = useForm<IncomeFormValues>({
    resolver: zodResolver(schema),
    defaultValues: empty,
    values: income ? fromIncome(income) : undefined,
  });
  useEffect(() => {
    if (!income && base?.id && !form.getValues("currencyId")) {
      form.setValue("currencyId", base.id);
    }
  }, [income, base?.id, form]);
  const values = useWatch({ control: form.control });
  const currency = currencies.data?.find((item) => item.id === values.currencyId);
  const receivedAt = parseSystemDateTime(values.receivedAt ?? "");
  const day = receivedAt ? (values.receivedAt ?? "").slice(0, 10) : "";
  const isForeign = Boolean(currency && !currency.isBase);
  const apiRate = useExchangeRateResolve(
    isForeign && values.rateSource === "API" && !sepayLocked ? currency?.id : undefined,
    day,
  );
  const taxEntry = usePlatformTaxRateResolve(values.platformId || undefined, day);

  const rate = sepayLocked
    ? Number(income?.exchangeRate ?? 1)
    : !isForeign
      ? 1
      : values.rateSource === "MANUAL"
        ? Number(values.exchangeRate || 0)
        : Number(apiRate.data?.rate ?? 0);
  const amount = sepayLocked
    ? Number(income?.amount ?? 0)
    : toVnd(values.originalAmount ?? "", rate);
  const autoRate = taxEntry.data?.taxWithheld ? Number(taxEntry.data.rate) : 0;
  const manualTax = values.isTaxManual && values.taxWithheld;
  const taxRate = values.isTaxManual
    ? values.taxWithheld
      ? Number(values.taxRate || 0)
      : 0
    : autoRate;
  const tax =
    manualTax && values.taxAmount ? Number(values.taxAmount) : withheldTax(amount, taxRate);
  const preview = {
    rate,
    rateDate: apiRate.data?.rateDate ?? null,
    rateError:
      isForeign &&
      values.rateSource === "API" &&
      !sepayLocked &&
      !apiRate.isFetching &&
      !apiRate.data,
    rateLoading: isForeign && values.rateSource === "API" && !sepayLocked && apiRate.isFetching,
    amount,
    taxRate,
    tax,
    gross: manualTax && values.taxAmount ? amount + tax : grossAmount(amount, taxRate),
    hasTaxEntry: Boolean(taxEntry.data),
    taxLoading: Boolean(values.platformId) && taxEntry.isFetching,
    taxError: Boolean(values.platformId) && taxEntry.isError,
    isForeign,
    sepayLocked,
  };

  const onSubmit = form.handleSubmit(async (formValues) => {
    const when = parseSystemDateTime(formValues.receivedAt);
    const input: IncomeInput = {
      receivedAt: when ? when.toISOString() : formValues.receivedAt,
      platformId: formValues.platformId || null,
      currencyId: formValues.currencyId,
      originalAmount: formValues.originalAmount,
      rateSource: formValues.rateSource,
      exchangeRate: formValues.rateSource === "MANUAL" ? formValues.exchangeRate : null,
      content: formValues.content,
      note: formValues.note,
      isTaxManual: formValues.isTaxManual,
    };
    if (formValues.isTaxManual) {
      input.taxWithheld = formValues.taxWithheld;
      input.taxRate = formValues.taxWithheld ? formValues.taxRate : "0";
      input.taxAmount =
        formValues.taxWithheld && formValues.taxAmount ? formValues.taxAmount : null;
    }
    if (sepayLocked) {
      delete input.receivedAt;
      delete input.rateSource;
      delete input.exchangeRate;
      if (currency?.isBase || !formValues.originalAmount) delete input.originalAmount;
    }
    try {
      const saved = await save.mutateAsync(input);
      if (!income) router.push(routes.incomeDetail(saved.id));
    } catch (error) {
      const fields = fieldErrors(error);
      const matched = INCOME_FORM_FIELDS.filter((name) => fields[name]);
      for (const name of matched) form.setError(name, { message: fields[name] });
      if (!matched.length) form.setError("root", { message: errorMessage(error) });
    }
  });
  return {
    form,
    onSubmit,
    isSubmitting: save.isPending,
    preview,
    currency,
    currencyOptions: (currencies.data ?? [])
      .filter((item) => item.isActive || item.id === income?.currencyId)
      .map((item) => ({ value: item.id, label: `${item.code} · ${item.name}` })),
    platformOptions: (platforms.data ?? []).map((platform) => ({
      value: platform.id,
      label: platform.name,
      disabled: !platform.isActive && platform.id !== income?.platformId,
    })),
    /**
     * Chọn tiền tệ; về tiền gốc thì chuyển nguồn tỷ giá sang tự động.
     *
     * @param currencyId - UUID tiền tệ người dùng vừa chọn.
     */
    onCurrencyChange: (currencyId: string) => {
      form.setValue("currencyId", currencyId, { shouldDirty: true, shouldValidate: true });
      if (currencyId === base?.id) form.setValue("rateSource", "API");
    },
    /**
     * Chọn nền tảng, chỉ gợi ý tiền tệ khi tạo và thực sự đổi lựa chọn.
     *
     * @param platformId - UUID nền tảng người dùng vừa chọn.
     */
    onPlatformChange: (platformId: string) => {
      const changed = platformId !== form.getValues("platformId");
      form.setValue("platformId", platformId, { shouldDirty: true, shouldValidate: true });
      const platform = platforms.data?.find((item) => item.id === platformId);
      if (platform && !income && changed) {
        form.setValue("currencyId", platform.defaultCurrencyId, {
          shouldDirty: true,
          shouldValidate: true,
        });
        if (platform.defaultCurrencyId === base?.id) form.setValue("rateSource", "API");
      }
    },
  };
}
