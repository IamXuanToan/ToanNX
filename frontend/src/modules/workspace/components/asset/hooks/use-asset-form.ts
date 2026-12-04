"use client";

import { getSystemCalendarDate } from "@/shares/lib/system-date";

import type { InlineLookupEntry } from "@/shares/components/common/inline-lookup-select.types";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, type FormEvent } from "react";
import { useWatch } from "react-hook-form";

import { useRouter } from "@/i18n/navigation";
import { useCurrencyOptions } from "@/modules/system/hooks/use-currency-options";
import type { Attachment } from "@/modules/system/types/attachment.types";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { useActionLock } from "@/shares/hooks/use-action-lock";
import { useRecordForm } from "@/shares/hooks/use-record-form";
import { useFormFiles } from "@/shares/hooks/use-form-files";
import { useApiFieldErrors } from "@/shares/hooks/use-api-field-errors";
import { formatIsoDate } from "@/shares/lib/date-time-input";
import { usePermission } from "@/modules/system/hooks/use-permission";
import { useWorkspaceOptions } from "../../../hooks/use-workspace-options";
import { WORKSPACE_OPTION_PERMISSIONS } from "../../../permissions/workspace-option-permission";

import { WORKSPACE_ROUTES } from "../../../constants/routes";
import { useSaveAsset } from "../../../hooks/use-save-asset";
import {
  ASSET_FORM_FIELDS,
  assetSchema,
  type AssetFormValues,
} from "../../../schemas/asset.schema";
import type { Asset, AssetInput } from "../../../types/asset.types";

/**
 * Ánh xạ thiết bị API sang field form, giữ FK riêng với snapshot nghiệp vụ.
 *
 * @param asset - Thiết bị đã tải, gồm tiền tệ và tệp hóa đơn.
 * @returns Giá trị chuỗi của các ô nhập và danh sách UUID tệp hiện tại.
 */
function toFormValues(asset: Asset): AssetFormValues {
  return {
    brandRefId: asset.brandRef?.id ?? "",
    categoryRefId: asset.categoryRef?.id ?? "",
    statusRefId: asset.statusRef?.id ?? "",
    purchaseChannelRefId: asset.purchaseChannelRef?.id ?? "",
    warrantyTypeRefId: asset.warrantyTypeRef?.id ?? "",
    name: asset.name,
    brand: asset.brand,
    modelCode: asset.modelCode,
    category: asset.category,
    serialNumber: asset.serialNumber,
    imei: asset.imei,
    status: asset.status,
    purchaseDate: asset.purchaseDate,
    purchasePrice: asset.purchasePrice ?? "0",
    currencyId: asset.currencyId,
    exchangeRate: asset.exchangeRate ?? "",
    purchaseStore: asset.purchaseStore,
    purchaseChannel: asset.purchaseChannel,
    purchaseBranchAddress: asset.purchaseBranchAddress,
    purchaseOrderCode: asset.purchaseOrderCode,
    purchaseOrderUrl: asset.purchaseOrderUrl,
    storeWarrantyContact: asset.storeWarrantyContact,
    warrantyType: asset.warrantyType,
    warrantyMonths: asset.warrantyMonths !== null ? String(asset.warrantyMonths) : "",
    warrantyStartDate: asset.warrantyStartDate ?? "",
    warrantyEndDate: asset.warrantyEndDate ?? "",
    warrantyProvider: asset.warrantyProvider,
    warrantyNote: asset.warrantyNote,
    invoiceAttachmentIds: asset.invoiceAttachments.map((f) => f.id),
    notes: asset.notes,
  };
}

/**
 * Điều khiển form thiết bị và lựa chọn danh mục/tiền tệ, chỉ gắn mặc định DB khi tạo mới.
 *
 * @param asset - Thiết bị đang sửa, bỏ trống khi thêm.
 * @returns Form, submit, tệp và callback danh mục; lỗi FK ánh xạ về ô đang hiển thị.
 */
export function useAssetForm(asset?: Asset) {
  const tValidation = useTranslations("workspace.validation");
  const router = useRouter();
  const save = useSaveAsset(asset?.id);
  const errorMessage = useApiErrorMessage();
  const fieldErrors = useApiFieldErrors();
  const runAction = useActionLock();
  const currencies = useCurrencyOptions();
  const canReadOptions = usePermission(WORKSPACE_OPTION_PERMISSIONS.read);
  const options = useWorkspaceOptions({}, canReadOptions);
  const baseCurrency = currencies.data?.find((c) => c.isBase);
  const schema = useMemo(() => assetSchema(tValidation), [tValidation]);

  const empty: AssetFormValues = {
    brandRefId: "",
    categoryRefId: "",
    statusRefId: "",
    purchaseChannelRefId: "",
    warrantyTypeRefId: "",
    name: "",
    brand: "",
    modelCode: "",
    category: "OTHER",
    serialNumber: "",
    imei: "",
    status: "IN_USE",
    purchaseDate: formatIsoDate(getSystemCalendarDate()),
    purchasePrice: "0",
    currencyId: baseCurrency?.id ?? "",
    exchangeRate: "",
    purchaseStore: "",
    purchaseChannel: "RETAILER",
    purchaseBranchAddress: "",
    purchaseOrderCode: "",
    purchaseOrderUrl: "",
    storeWarrantyContact: "",
    warrantyType: "MANUFACTURER",
    warrantyMonths: "",
    warrantyStartDate: "",
    warrantyEndDate: "",
    warrantyProvider: "",
    warrantyNote: "",
    invoiceAttachmentIds: [],
    notes: "",
  };

  const form = useRecordForm<AssetFormValues>({
    recordId: asset?.id,
    resolver: zodResolver(schema),
    defaultValues: empty,
    values: asset ? toFormValues(asset) : undefined,
  });
  const attachmentIds = useWatch({ control: form.control, name: "invoiceAttachmentIds" });
  const fileState = useFormFiles<Attachment>({
    recordId: asset?.id,
    selectedIds: attachmentIds,
    sourceFiles: asset?.invoiceAttachments,
    /**
     * Ghi liên kết tệp vào nháp.
     *
     * @param ids - UUID tệp theo thứ tự chọn.
     */
    onChange: (ids) =>
      form.setValue("invoiceAttachmentIds", ids, { shouldDirty: true, shouldValidate: true }),
  });

  useEffect(() => {
    if (!asset && baseCurrency && !form.getValues("currencyId"))
      form.setValue("currencyId", baseCurrency.id);
  }, [asset, baseCurrency, form]);

  useEffect(() => {
    if (asset) return;
    const bindings = [
      ["category", "ASSET_CATEGORY"],
      ["status", "ASSET_STATUS"],
      ["purchaseChannel", "ASSET_PURCHASE_CHANNEL"],
      ["warrantyType", "ASSET_WARRANTY_TYPE"],
    ] as const;
    for (const [field, kind] of bindings) {
      if (form.getValues(`${field}RefId`)) continue;
      const entry = options.data?.find(
        (item) =>
          item.kind === kind && item.isActive && item.semanticCode === form.getValues(field),
      );
      if (entry) form.setValue(`${field}RefId`, entry.id);
    }
  }, [asset, options.data, form]);

  const currencyId = useWatch({ control: form.control, name: "currencyId" });
  const selectedCurrency = currencies.data?.find((c) => c.id === currencyId);

  const watchedReferences = useWatch({
    control: form.control,
    name: [
      "brandRefId",
      "categoryRefId",
      "statusRefId",
      "purchaseChannelRefId",
      "warrantyTypeRefId",
    ],
  });
  const lookupRefIds = {
    brand: watchedReferences[0],
    category: watchedReferences[1],
    status: watchedReferences[2],
    purchaseChannel: watchedReferences[3],
    warrantyType: watchedReferences[4],
  };
  /**
   * Cập nhật đồng thời FK và snapshot của danh mục người dùng vừa chọn.
   *
   * @param field - Tên danh mục trong form thiết bị.
   * @param entry - Bản ghi DB đã chọn, hoặc null để bỏ FK.
   * @param legacyValue - Snapshot nghiệp vụ tương thích backend.
   */
  const selectLookup = (
    field: "brand" | "category" | "status" | "purchaseChannel" | "warrantyType",
    entry: InlineLookupEntry | null,
    legacyValue: string,
  ) => {
    form.setValue(`${field}RefId`, entry?.id ?? "", { shouldDirty: true });
    form.setValue(field, legacyValue as AssetFormValues[typeof field], {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const input: AssetInput = {
      brandRefId: values.brandRefId || null,
      categoryRefId: values.categoryRefId || null,
      statusRefId: values.statusRefId || null,
      purchaseChannelRefId: values.purchaseChannelRefId || null,
      warrantyTypeRefId: values.warrantyTypeRefId || null,
      name: values.name,
      brand: values.brand,
      modelCode: values.modelCode,
      category: values.category,
      serialNumber: values.serialNumber,
      imei: values.imei,
      status: values.status,
      purchaseDate: values.purchaseDate,
      purchasePrice: values.purchasePrice || "0",
      currencyId: values.currencyId,
      exchangeRate: values.exchangeRate ? values.exchangeRate : null,
      purchaseStore: values.purchaseStore,
      purchaseChannel: values.purchaseChannel,
      purchaseBranchAddress: values.purchaseBranchAddress,
      purchaseOrderCode: values.purchaseOrderCode,
      purchaseOrderUrl: values.purchaseOrderUrl,
      storeWarrantyContact: values.storeWarrantyContact,
      warrantyType: values.warrantyType,
      warrantyMonths: values.warrantyMonths ? Number(values.warrantyMonths) : null,
      warrantyStartDate: values.warrantyStartDate || null,
      warrantyEndDate: values.warrantyEndDate || null,
      warrantyProvider: values.warrantyProvider,
      warrantyNote: values.warrantyNote,
      invoiceAttachmentIds: values.invoiceAttachmentIds,
      notes: values.notes,
    };
    try {
      const saved = await save.mutateAsync(input);
      // Xác nhận snapshot server và bỏ dirty sau lưu, khác với refetch nền cần giữ nháp.
      if (asset) form.reset(toFormValues(saved), { keepDirtyValues: false, keepDirty: false });
      if (!asset) {
        router.push(WORKSPACE_ROUTES.assetDetail(saved.id));
      }
    } catch (error) {
      const fields = fieldErrors(error);
      const matched = ASSET_FORM_FIELDS.filter((name) => fields[name]);
      for (const name of matched) {
        const visible = name.endsWith("RefId")
          ? (name.slice(0, -5) as
              "brand" | "category" | "status" | "purchaseChannel" | "warrantyType")
          : name;
        form.setError(visible, { message: fields[name] });
      }
      if (!matched.length) form.setError("root", { message: errorMessage(error) });
    }
  });

  return {
    lookupRefIds,
    selectLookup,
    form,
    /**
     * Chặn gửi HTML/lan form và khóa trọn validate/lưu trước khi pending render lại.
     *
     * @param event - Sự kiện submit tùy chọn của form thiết bị.
     * @returns Promise validate/lưu và điều hướng, bỏ lần gửi trùng đang bận.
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
    isForeign: Boolean(selectedCurrency && !selectedCurrency.isBase),
    currencyOptions: (currencies.data ?? [])
      .filter((item) => item.isActive || item.id === asset?.currencyId)
      .map((item) => ({ value: item.id, label: `${item.code} · ${item.name}` })),
  };
}
