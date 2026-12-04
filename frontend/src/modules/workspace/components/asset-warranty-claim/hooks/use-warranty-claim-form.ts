"use client";

import { getSystemCalendarDate } from "@/shares/lib/system-date";

import { zodResolver } from "@hookform/resolvers/zod";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, type FormEvent } from "react";
import { useWatch } from "react-hook-form";

import { useRouter } from "@/i18n/navigation";
import { useCurrencyOptions } from "@/modules/system/hooks/use-currency-options";
import type { Attachment } from "@/modules/system/types/attachment.types";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { useApiFieldErrors } from "@/shares/hooks/use-api-field-errors";
import { useActionLock } from "@/shares/hooks/use-action-lock";
import { useRecordForm } from "@/shares/hooks/use-record-form";
import { useFormFiles } from "@/shares/hooks/use-form-files";
import { formatIsoDate } from "@/shares/lib/date-time-input";

import { WORKSPACE_ROUTES } from "../../../constants/routes";
import { useAssetOptions } from "../../../hooks/use-asset-options";
import { useSaveWarrantyClaim } from "../../../hooks/use-save-warranty-claim";
import {
  ASSET_WARRANTY_CLAIM_FORM_FIELDS,
  assetWarrantyClaimSchema,
  type AssetWarrantyClaimFormValues,
} from "../../../schemas/asset-warranty-claim.schema";
import type {
  AssetWarrantyClaim,
  AssetWarrantyClaimInput,
} from "../../../types/asset-warranty-claim.types";

/**
 * Chuyển bản ghi phiếu sang các ô nhập chuỗi và UUID chứng từ.
 *
 * @param claim - Phiếu đã tải từ API.
 * @returns Giá trị form, ngày trống và danh sách file hiện có.
 */
function toFormValues(claim: AssetWarrantyClaim): AssetWarrantyClaimFormValues {
  return {
    assetId: claim.assetId,
    claimCode: claim.claimCode,
    claimType: claim.claimType,
    status: claim.status,
    submittedDate: claim.submittedDate,
    estimatedReturnDate: claim.estimatedReturnDate ?? "",
    returnedDate: claim.returnedDate ?? "",
    serviceCenter: claim.serviceCenter,
    serviceCenterAddress: claim.serviceCenterAddress,
    serviceCenterContact: claim.serviceCenterContact,
    externalTicketCode: claim.externalTicketCode,
    issueDescription: claim.issueDescription,
    resolutionNotes: claim.resolutionNotes,
    isCoveredByWarranty: claim.isCoveredByWarranty,
    cost: claim.cost ?? "0",
    currencyId: claim.currencyId,
    exchangeRate: claim.exchangeRate ?? "",
    partWarrantyMonths: claim.partWarrantyMonths !== null ? String(claim.partWarrantyMonths) : "",
    partWarrantyEndDate: claim.partWarrantyEndDate ?? "",
    attachmentIds: claim.attachments.map((f) => f.id),
  };
}

/**
 * Điều khiển form phiếu bảo hành, liên kết thiết bị và lỗi API theo locale/field.
 *
 * @param claim - Phiếu đang sửa; tạo mới nhận thiết bị gợi ý từ query assetId.
 * @returns Form, submit, URL quay lại, trạng thái tiền tệ và callback chứng từ.
 */
export function useWarrantyClaimForm(claim?: AssetWarrantyClaim) {
  const tValidation = useTranslations("workspace.validation");
  const searchParams = useSearchParams();
  const initialAssetId = searchParams?.get("assetId") ?? "";
  const router = useRouter();
  const save = useSaveWarrantyClaim(claim?.id);
  const errorMessage = useApiErrorMessage();
  const fieldErrors = useApiFieldErrors();
  const runAction = useActionLock();
  const assets = useAssetOptions();
  const currencies = useCurrencyOptions();
  const baseCurrency = currencies.data?.find((c) => c.isBase);
  const schema = useMemo(() => assetWarrantyClaimSchema(tValidation), [tValidation]);

  const empty: AssetWarrantyClaimFormValues = {
    assetId: initialAssetId,
    claimCode: "",
    claimType: "WARRANTY",
    status: "SUBMITTED",
    submittedDate: formatIsoDate(getSystemCalendarDate()),
    estimatedReturnDate: "",
    returnedDate: "",
    serviceCenter: "",
    serviceCenterAddress: "",
    serviceCenterContact: "",
    externalTicketCode: "",
    issueDescription: "",
    resolutionNotes: "",
    isCoveredByWarranty: true,
    cost: "0",
    currencyId: baseCurrency?.id ?? "",
    exchangeRate: "",
    partWarrantyMonths: "",
    partWarrantyEndDate: "",
    attachmentIds: [],
  };

  const form = useRecordForm<AssetWarrantyClaimFormValues>({
    recordId: claim?.id,
    resolver: zodResolver(schema),
    defaultValues: empty,
    values: claim ? toFormValues(claim) : undefined,
  });
  const attachmentIds = useWatch({ control: form.control, name: "attachmentIds" });
  const fileState = useFormFiles<Attachment>({
    recordId: claim?.id,
    selectedIds: attachmentIds,
    sourceFiles: claim?.attachments,
    /**
     * Ghi liên kết chứng từ vào nháp.
     *
     * @param ids - UUID tệp theo thứ tự người dùng chọn.
     */
    onChange: (ids) =>
      form.setValue("attachmentIds", ids, { shouldDirty: true, shouldValidate: true }),
  });

  useEffect(() => {
    if (!claim && baseCurrency && !form.getValues("currencyId")) {
      form.setValue("currencyId", baseCurrency.id);
    }
  }, [claim, baseCurrency, form]);

  const currencyId = useWatch({ control: form.control, name: "currencyId" });
  const watchedAssetId = useWatch({ control: form.control, name: "assetId" });
  const selectedCurrency = currencies.data?.find((c) => c.id === currencyId);
  const returnAssetId = claim?.assetId || initialAssetId || watchedAssetId;
  const cancelHref = returnAssetId
    ? {
        ...WORKSPACE_ROUTES.assetDetail(returnAssetId),
        query: { tab: "claims" },
      }
    : WORKSPACE_ROUTES.assets;

  const onSubmit = form.handleSubmit(async (values) => {
    const input: AssetWarrantyClaimInput = {
      assetId: values.assetId,
      claimCode: values.claimCode,
      claimType: values.claimType,
      status: values.status,
      submittedDate: values.submittedDate,
      estimatedReturnDate: values.estimatedReturnDate || null,
      returnedDate: values.returnedDate || null,
      serviceCenter: values.serviceCenter,
      serviceCenterAddress: values.serviceCenterAddress,
      serviceCenterContact: values.serviceCenterContact,
      externalTicketCode: values.externalTicketCode,
      issueDescription: values.issueDescription,
      resolutionNotes: values.resolutionNotes,
      isCoveredByWarranty: values.isCoveredByWarranty,
      cost: values.cost || "0",
      currencyId: values.currencyId,
      exchangeRate: values.exchangeRate || null,
      partWarrantyMonths: values.partWarrantyMonths ? Number(values.partWarrantyMonths) : null,
      partWarrantyEndDate: values.partWarrantyEndDate || null,
      attachmentIds: values.attachmentIds,
    };
    try {
      const saved = await save.mutateAsync(input);
      if (claim) form.reset(toFormValues(saved), { keepDirtyValues: false, keepDirty: false });
      if (!claim) {
        router.push(WORKSPACE_ROUTES.warrantyClaimDetail(saved.id));
      }
    } catch (error) {
      const fields = fieldErrors(error);
      const matched = ASSET_WARRANTY_CLAIM_FORM_FIELDS.filter((name) => fields[name]);
      for (const name of matched) form.setError(name, { message: fields[name] });
      if (!matched.length) form.setError("root", { message: errorMessage(error) });
    }
  });

  return {
    form,
    /**
     * Hủy submit HTML/lan form và khóa trọn validate/lưu trước khi pending render lại.
     *
     * @param event - Sự kiện submit tùy chọn của form phiếu.
     * @returns Promise hoàn tất hoặc bỏ lần gửi trùng đang bận.
     */
    onSubmit: (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault();
      event?.stopPropagation();
      return runAction(() => onSubmit(event));
    },
    isSubmitting: save.isPending || form.formState.isSubmitting,
    assetOptions: assets.options,
    cancelHref,
    files: fileState.files,
    addFiles: fileState.addFiles,
    removeFile: fileState.removeFile,
    isForeign: Boolean(selectedCurrency && !selectedCurrency.isBase),
    currencyOptions: (currencies.data ?? [])
      .filter((item) => item.isActive || item.id === claim?.currencyId)
      .map((item) => ({ value: item.id, label: `${item.code} · ${item.name}` })),
  };
}
