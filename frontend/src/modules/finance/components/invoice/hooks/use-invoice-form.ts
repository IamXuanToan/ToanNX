"use client";

import { getSystemCalendarDate } from "@/shares/lib/system-date";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useMemo, type FormEvent } from "react";
import { useWatch } from "react-hook-form";

import { useRouter } from "@/i18n/navigation";
import { useCurrencyOptions } from "@/modules/system/hooks/use-currency-options";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { useApiFieldErrors } from "@/shares/hooks/use-api-field-errors";
import { useActionLock } from "@/shares/hooks/use-action-lock";
import { useRecordForm } from "@/shares/hooks/use-record-form";
import { useFormFiles } from "@/shares/hooks/use-form-files";
import { formatIsoDate } from "@/shares/lib/date-time-input";
import type { InlineLookupEntry } from "@/shares/components/common/inline-lookup-select.types";

import { useFinanceRoutes } from "../../../hooks/use-finance-routes";
import { useIncomeOptions } from "../../../hooks/use-income-options";
import { usePlatformOptions } from "../../../hooks/use-platform-options";
import { useSaveInvoice } from "../../../hooks/use-save-invoice";
import {
  INVOICE_FORM_FIELDS,
  invoiceSchema,
  type InvoiceFormValues,
} from "../../../schemas/invoice.schema";
import type { Invoice, InvoiceInput } from "../../../types/invoice.types";
import type { InvoiceAttachment } from "../../../types/invoice-attachment.types";

/**
 * Đổi snapshot hóa đơn thành giá trị form, giữ Decimal dạng chuỗi và UUID liên kết.
 *
 * @param invoice - Hóa đơn đã tải với metadata tệp riêng tư.
 * @returns Giá trị nhập không qua số thực; thuế null được biểu diễn bằng ô trống.
 */
function fromInvoice(invoice: Invoice): InvoiceFormValues {
  return {
    docType: invoice.docType,
    docTypeRefId: invoice.docTypeRef?.id ?? "",
    number: invoice.number,
    issuer: invoice.issuer,
    issuerTaxCode: invoice.issuerTaxCode,
    issuedOn: invoice.issuedOn,
    periodFrom: invoice.periodFrom ?? "",
    periodTo: invoice.periodTo ?? "",
    platformId: invoice.platformId ?? "",
    currencyId: invoice.currencyId,
    originalAmount: invoice.originalAmount,
    originalTaxAmount: invoice.originalTaxAmount ?? "",
    rateSource: invoice.rateSource === "MANUAL" ? "MANUAL" : "API",
    exchangeRate: invoice.exchangeRate,
    attachmentIds: invoice.attachments.map((file) => file.id),
    incomeIds: invoice.incomeIds,
    note: invoice.note,
  };
}

/**
 * State form hóa đơn: file (riêng tư, bắt buộc), giao dịch gắn (lọc theo nền tảng + năm ngày lập), tiền tệ.
 *
 * @param invoice - Hóa đơn đang sửa.
 * @returns Form, submit, lựa chọn, file đã chọn.
 */
export function useInvoiceForm(invoice?: Invoice) {
  const t = useTranslations("finance.validation");
  const router = useRouter();
  const routes = useFinanceRoutes();
  const save = useSaveInvoice(invoice?.id);
  const errorMessage = useApiErrorMessage();
  const fieldErrors = useApiFieldErrors();
  const runAction = useActionLock();
  const currencies = useCurrencyOptions();
  const platforms = usePlatformOptions();
  const base = currencies.data?.find((currency) => currency.isBase);
  const schema = useMemo(() => invoiceSchema(t, { baseCurrencyId: base?.id }), [t, base?.id]);
  const empty: InvoiceFormValues = {
    docTypeRefId: "",
    docType: "WITHHOLDING_CERTIFICATE",
    number: "",
    issuer: "",
    issuerTaxCode: "",
    issuedOn: formatIsoDate(getSystemCalendarDate()),
    periodFrom: "",
    periodTo: "",
    platformId: "",
    currencyId: base?.id ?? "",
    originalAmount: "",
    originalTaxAmount: "",
    rateSource: "API",
    exchangeRate: "",
    attachmentIds: [],
    incomeIds: [],
    note: "",
  };
  const form = useRecordForm<InvoiceFormValues>({
    recordId: invoice?.id,
    resolver: zodResolver(schema),
    defaultValues: empty,
    values: invoice ? fromInvoice(invoice) : base ? empty : undefined,
  });
  const attachmentIds = useWatch({ control: form.control, name: "attachmentIds" });
  const fileState = useFormFiles<InvoiceAttachment>({
    recordId: invoice?.id,
    selectedIds: attachmentIds,
    sourceFiles: invoice?.attachments,
    /**
     * Đánh dấu liên kết file đã thay đổi, giữ metadata riêng trong common.
     *
     * @param ids - Danh sách UUID theo thứ tự người dùng chọn.
     */
    onChange: (ids) =>
      form.setValue("attachmentIds", ids, { shouldDirty: true, shouldValidate: true }),
  });
  const platformId = useWatch({ control: form.control, name: "platformId" });
  const docTypeRefId = useWatch({ control: form.control, name: "docTypeRefId" });
  /**
   * Chọn loại chứng từ theo FK và mã ngữ nghĩa được API trả về.
   *
   * @param entry - Danh mục đã chọn; null khi bỏ liên kết.
   * @param value - Mã nền tương ứng của loại chứng từ.
   */
  const selectDocType = (entry: InlineLookupEntry | null, value: string) => {
    form.setValue("docTypeRefId", entry?.id ?? "", { shouldDirty: true });
    form.setValue("docType", value as InvoiceFormValues["docType"], {
      shouldDirty: true,
      shouldValidate: true,
    });
  };
  const issuedOn = useWatch({ control: form.control, name: "issuedOn" });
  const currencyId = useWatch({ control: form.control, name: "currencyId" });
  const year = issuedOn ? Number(issuedOn.slice(0, 4)) : undefined;
  const incomes = useIncomeOptions(
    { platform: platformId || undefined, year, amountStatus: "OK" },
    Boolean(year),
  );
  const currency = currencies.data?.find((item) => item.id === currencyId);

  const onSubmit = form.handleSubmit(async (values) => {
    const manualRate = values.currencyId !== base?.id && values.rateSource === "MANUAL";
    const input: InvoiceInput = {
      ...values,
      docTypeRefId: values.docTypeRefId || null,
      periodFrom: values.periodFrom || null,
      periodTo: values.periodTo || null,
      platformId: values.platformId || null,
      originalTaxAmount: values.originalTaxAmount || null,
      rateSource: manualRate ? "MANUAL" : "API",
      exchangeRate: manualRate ? values.exchangeRate : null,
    };
    try {
      const saved = await save.mutateAsync(input);
      if (invoice) form.reset(fromInvoice(saved), { keepDirtyValues: false, keepDirty: false });
      if (!invoice) router.push(routes.invoiceDetail(saved.id));
    } catch (error) {
      const fields = fieldErrors(error);
      const matched = INVOICE_FORM_FIELDS.filter((name) => fields[name]);
      for (const name of matched)
        form.setError(name === "docTypeRefId" ? "docType" : name, { message: fields[name] });
      if (!matched.length) form.setError("root", { message: errorMessage(error) });
    }
  });
  return {
    docTypeRefId,
    selectDocType,
    form,
    /**
     * Hủy HTML/lan form trước khóa đồng bộ và giữ một lượt validate/lưu/điều hướng.
     *
     * @param event - Sự kiện submit tùy chọn.
     * @returns Promise của lượt lưu, bỏ lần gọi trùng đang bận.
     */
    onSubmit: (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault();
      event?.stopPropagation();
      return runAction(() => onSubmit(event));
    },
    isSubmitting: save.isPending || form.formState.isSubmitting,
    files: fileState.files,
    addFiles: fileState.addFiles,
    removeFile: fileState.removeFile,
    isForeign: Boolean(currency && !currency.isBase),
    currencyOptions: (currencies.data ?? [])
      .filter((item) => item.isActive || item.id === invoice?.currencyId)
      .map((item) => ({ value: item.id, label: `${item.code} · ${item.name}` })),
    platformOptions: (platforms.data ?? []).map((platform) => ({
      value: platform.id,
      label: platform.name,
    })),
    incomes: incomes.data ?? [],
  };
}
