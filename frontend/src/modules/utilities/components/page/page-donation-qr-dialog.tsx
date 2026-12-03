"use client";

import Image from "next/image";
import { Check, Copy, QrCode, Zap } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { cn } from "cn";

import { AttachmentImageUploadView } from "@/modules/system/views/attachment/attachment-image-upload-view";
import { SelectField } from "@/shares/components/common/select-field";
import { Form } from "@/shares/components/common/form";
import { Button } from "@/shares/components/ui/button";
import { Checkbox } from "@/shares/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shares/components/ui/dialog";
import { Input } from "@/shares/components/ui/input";
import { Label } from "@/shares/components/ui/label";
import { Skeleton } from "@/shares/components/ui/skeleton";
import { normalizeMediaUrl } from "@/shares/lib/asset-paths";

import type { DonationQrItem, QrAccountType } from "../../types/page.types";
import { DONATION_POPULAR_BANKS } from "../../constants/donation-qr";
import { usePageDonationQrDialog } from "./hooks/use-page-donation-qr-dialog";

/** Trạng thái mở, phương thức gốc và callback xác nhận nháp của dialog QR. */
export interface PageDonationQrDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialItem?: DonationQrItem | null;
  onSave: (item: DonationQrItem) => void;
}

/**
 * Hộp thoại tạo và chỉnh sửa phương thức nhận tiền / Mã QR cho trang Quyên góp (Donation):
 * Hỗ trợ VietQR ngân hàng và Mã QR tùy chỉnh (tải ảnh lên) kèm xem trước trực tiếp.
 * Layout chia cột linh hoạt, chống tràn khung và tối ưu responsive trên mọi thiết bị.
 *
 * @param props - Trạng thái mở, phương thức đang sửa và callback lưu/đóng.
 * @param props.open - Trạng thái mở hiện tại của hộp thoại hoặc menu.
 * @param props.onOpenChange - Callback cập nhật trạng thái mở của hộp thoại hoặc menu.
 * @param props.initialItem - Phần tử dùng để điền dữ liệu ban đầu khi mở giao diện.
 * @param props.onSave - Callback lưu dữ liệu hiện tại.
 * @returns Hộp chỉnh phương thức nhận tiền và xem trước QR.
 */
export function PageDonationQrDialog({
  open,
  onOpenChange,
  initialItem,
  onSave,
}: PageDonationQrDialogProps) {
  const t = useTranslations("utilities.customPages.pages.donationEditor");

  const fieldId = useId();
  const state = usePageDonationQrDialog({
    initialItem,
    onSave,
    /** Đóng sau khi nháp đã được caller nhận. */
    onClose: () => onOpenChange(false),
  });

  const [hasPreviewError, setHasPreviewError] = useState(false);
  const [prevPreviewSvg, setPrevPreviewSvg] = useState(state.previewSvg);

  if (state.previewSvg !== prevPreviewSvg) {
    setPrevPreviewSvg(state.previewSvg);
    setHasPreviewError(false);
  }

  const QR_TYPE_OPTIONS: Array<{ value: QrAccountType; label: string }> = [
    { value: "BANK_TRANSFER", label: t("qrTypeBank") },
    { value: "CUSTOM", label: t("qrTypeCustom") },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[95vw] grid-cols-1 overflow-x-hidden overflow-y-auto p-4 sm:max-w-3xl sm:p-6 md:max-w-4xl md:p-8 lg:max-w-5xl">
        <DialogHeader className="pb-1">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <QrCode className="text-primary size-5" />
            <span>{initialItem ? t("editQrMethod") : t("addQrMethod")}</span>
          </DialogTitle>
        </DialogHeader>

        <Form onSubmit={state.handleSubmit}>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
            {/* Cột trái: Cấu hình thông tin tài khoản & Kiểu dáng */}
            <div className="w-full min-w-0 space-y-4 md:col-span-7">
              {/* 1. Chọn loại phương thức */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">{t("qrType")}</Label>
                <div className="flex flex-wrap gap-1.5">
                  {QR_TYPE_OPTIONS.map((opt) => (
                    <Button
                      key={opt.value}
                      type="button"
                      aria-pressed={state.type === opt.value}
                      variant={state.type === opt.value ? "default" : "outline"}
                      size="sm"
                      onClick={() => state.handleTypeChange(opt.value)}
                      className="h-10 px-2.5 text-xs font-normal"
                    >
                      {opt.label}
                    </Button>
                  ))}
                </div>
              </div>

              {/* 2. Cấu hình chi tiết */}
              {state.type === "BANK_TRANSFER" ? (
                <div className="space-y-3.5">
                  <div className="space-y-1">
                    <Label htmlFor={`${fieldId}-title`} className="text-xs font-medium">
                      {t("methodTitle")}
                    </Label>
                    <Input
                      id={`${fieldId}-title`}
                      value={state.title}
                      onChange={(e) => state.setTitle(e.target.value)}
                      placeholder={t("methodTitlePlaceholder")}
                      className="h-10 text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={`${fieldId}-bank`} className="text-xs font-medium">
                      {t("bankSelect")}
                    </Label>
                    <div className="flex flex-wrap gap-1 pb-1">
                      {DONATION_POPULAR_BANKS.map((b) => (
                        <Button
                          key={b.bin}
                          type="button"
                          aria-pressed={state.bankBin === b.bin}
                          variant={state.bankBin === b.bin ? "secondary" : "outline"}
                          size="sm"
                          onClick={() => state.handleBankChange(b.bin)}
                          className="h-10 px-2 text-[11px] font-normal"
                        >
                          {b.shortName}
                        </Button>
                      ))}
                    </div>
                    <SelectField
                      id={`${fieldId}-bank`}
                      value={state.bankBin}
                      onValueChange={state.handleBankChange}
                      searchable
                      disabled={state.isBanksLoading}
                      options={state.banks.map((b) => ({
                        value: b.bin,
                        label: b.shortName,
                        description: b.name,
                      }))}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label
                        htmlFor={`${fieldId}-account`}
                        className="flex items-center gap-1 text-xs font-medium"
                      >
                        <span>{t("accountNumber")}</span>
                        <span
                          aria-hidden
                          className="text-destructive text-sm leading-none font-medium"
                        >
                          *
                        </span>
                      </Label>
                      <Input
                        id={`${fieldId}-account`}
                        inputMode="numeric"
                        value={state.accountNumber}
                        onChange={(e) => state.setAccountNumber(e.target.value)}
                        placeholder={t("accountNumberPlaceholder")}
                        className="h-10 font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label
                        htmlFor={`${fieldId}-holder`}
                        className="flex items-center gap-1 text-xs font-medium"
                      >
                        <span>{t("accountHolder")}</span>
                        <span
                          aria-hidden
                          className="text-destructive text-sm leading-none font-medium"
                        >
                          *
                        </span>
                      </Label>
                      <Input
                        id={`${fieldId}-holder`}
                        value={state.accountHolder}
                        onChange={(e) => state.setAccountHolder(e.target.value.toUpperCase())}
                        placeholder={t("accountHolderPlaceholder")}
                        className="h-10 text-xs uppercase"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor={`${fieldId}-note`} className="text-xs font-medium">
                      {t("qrNote")}
                    </Label>
                    <Input
                      id={`${fieldId}-note`}
                      value={state.note}
                      onChange={(e) => state.setNote(e.target.value)}
                      placeholder={t("qrNotePlaceholder")}
                      maxLength={50}
                      className="h-10 text-xs"
                    />
                  </div>
                </div>
              ) : (
                /* Cấu hình cho phương thức tùy chỉnh tải ảnh (MoMo, ZaloPay, PayPal, v.v.) */
                <div className="space-y-3.5">
                  <div className="space-y-1">
                    <Label
                      htmlFor={`${fieldId}-title`}
                      className="flex items-center gap-1 text-xs font-medium"
                    >
                      <span>{t("methodTitle")}</span>
                      <span
                        aria-hidden
                        className="text-destructive text-sm leading-none font-medium"
                      >
                        *
                      </span>
                    </Label>
                    <Input
                      id={`${fieldId}-title`}
                      value={state.title}
                      onChange={(e) => state.setTitle(e.target.value)}
                      placeholder={t("customTitlePlaceholder")}
                      className="h-10 text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="flex items-center gap-1 text-xs font-medium">
                      <span>{t("customQrImage")}</span>
                      <span
                        aria-hidden
                        className="text-destructive text-sm leading-none font-medium"
                      >
                        *
                      </span>
                    </Label>
                    <AttachmentImageUploadView
                      value={
                        state.customImageId
                          ? {
                              id: state.customImageId,
                              url: state.customImageUrl ?? "",
                              name: t("qrFallback"),
                              contentType: "image/png",
                            }
                          : null
                      }
                      onChange={(file) => {
                        state.setCustomImageId(file?.id ?? null);
                        state.setCustomImageUrl(file?.url);
                      }}
                      shape="square"
                      hint={t("customQrImageHint")}
                      aria-label={t("customQrImage")}
                    />
                  </div>

                  <div className="grid items-start gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor={`${fieldId}-account`} className="text-xs font-medium">
                        {t("customAccountInfo")}
                      </Label>
                      <Input
                        id={`${fieldId}-account`}
                        value={state.accountNumber}
                        onChange={(e) => state.setAccountNumber(e.target.value)}
                        placeholder={t("customAccountPlaceholder")}
                        className="h-10 font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`${fieldId}-holder`} className="text-xs font-medium">
                        {t("accountHolder")}
                      </Label>
                      <Input
                        id={`${fieldId}-holder`}
                        value={state.accountHolder}
                        onChange={(e) => state.setAccountHolder(e.target.value.toUpperCase())}
                        placeholder={t("accountHolderPlaceholder")}
                        className="h-10 text-xs uppercase"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor={`${fieldId}-note`} className="text-xs font-medium">
                      {t("qrNote")}
                    </Label>
                    <Input
                      id={`${fieldId}-note`}
                      value={state.note}
                      onChange={(e) => state.setNote(e.target.value)}
                      placeholder={t("qrNotePlaceholder")}
                      maxLength={50}
                      className="h-10 text-xs"
                    />
                  </div>
                </div>
              )}

              {/* 3. Cài đặt hiển thị & Webhook SePay */}
              <div className="border-border/60 bg-muted/20 space-y-3.5 rounded-xl border p-3">
                {/* Checkbox ẩn số tiền */}
                <div className="flex items-start gap-2.5">
                  <Checkbox
                    id="qr-hide-amount"
                    checked={state.hideAmount}
                    onCheckedChange={(checked) => state.setHideAmount(Boolean(checked))}
                    className="mt-0.5"
                  />
                  <div className="space-y-0.5">
                    <Label htmlFor="qr-hide-amount" className="cursor-pointer text-xs font-medium">
                      {t("hideAmountLabel")}
                    </Label>
                    <p className="text-muted-foreground text-[11px]">{t("hideAmountHint")}</p>
                  </div>
                </div>

                {/* Checkbox phương thức mặc định */}
                <div className="flex items-center gap-2.5">
                  <Checkbox
                    id="qr-is-default"
                    checked={state.isDefault}
                    onCheckedChange={(checked) => state.setIsDefault(Boolean(checked))}
                  />
                  <Label htmlFor="qr-is-default" className="cursor-pointer text-xs font-medium">
                    {t("isDefaultLabel")}
                  </Label>
                </div>

                {/* Khối cấu hình Webhook SePay */}
                <div className="border-border/60 bg-card space-y-2 rounded-lg border p-2.5 shadow-2xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Zap className="size-4 text-amber-500" />
                      <Label
                        htmlFor="qr-webhook-enabled"
                        className="cursor-pointer text-xs font-semibold"
                      >
                        {t("webhookAutoLabel")}
                      </Label>
                    </div>
                    <Checkbox
                      id="qr-webhook-enabled"
                      checked={state.webhookEnabled}
                      onCheckedChange={(checked) => state.handleToggleWebhook(Boolean(checked))}
                    />
                  </div>

                  {state.webhookEnabled ? (
                    <div className="space-y-2 pt-1 text-xs">
                      <p className="text-muted-foreground text-[11px]">
                        {t("webhookCopyInstruction")}
                      </p>
                      <div className="flex items-center gap-1.5">
                        <Input
                          value={state.webhookUrl}
                          readOnly
                          className="text-muted-foreground h-10 font-mono text-[11px]"
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={state.handleCopyWebhookUrl}
                          className="h-10 shrink-0 gap-1 px-2.5 text-xs"
                        >
                          <Copy className="size-3.5" />
                          <span>{t("copyButton")}</span>
                        </Button>
                      </div>
                      <div className="bg-muted/40 text-muted-foreground space-y-0.5 rounded-md p-2 text-[11px]">
                        <p className="text-foreground font-medium">{t("webhookGuideTitle")}</p>
                        <p>{t("webhookGuideStep1")}</p>
                        <p>{t("webhookGuideStep2")}</p>
                        <p>{t("webhookGuideStep3")}</p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-[11px]">{t("webhookDisabledHint")}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Cột phải: Live Preview mô phỏng màn hình thật */}
            <div className="bg-muted/15 flex w-full min-w-0 flex-col items-center justify-start self-start rounded-2xl border border-dashed p-3 sm:p-4 md:sticky md:top-2 md:col-span-5">
              <div className="mb-3 flex w-full items-center justify-between">
                <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                  {t("livePreview")}
                </span>
                <span className="text-muted-foreground/80 font-mono text-[10px]">
                  {t("mockPhoneScreen")}
                </span>
              </div>

              {/* Khung mô phỏng Card phương thức trên trang quyên góp thật */}
              <div className="border-border bg-card w-full max-w-[280px] rounded-2xl border p-3.5 shadow-xs sm:p-4">
                {/* Tab phương thức giả lập đang được chọn */}
                <div className="mb-3 flex justify-center">
                  <span className="bg-primary text-primary-foreground inline-flex h-7 items-center gap-1.5 rounded-xl px-3 text-xs font-medium shadow-2xs">
                    <span className="text-[10px] opacity-80">
                      [{state.type === "BANK_TRANSFER" ? "VietQR" : t("livePreviewBadgeCustom")}]
                    </span>
                    <span className="max-w-[140px] truncate">
                      {state.title ||
                        (state.type === "BANK_TRANSFER" ? "MBBank" : t("momoFallback"))}
                    </span>
                  </span>
                </div>

                {/* Khung ảnh mã QR */}
                <div
                  className={cn(
                    "border-border bg-muted/40 relative mb-3 flex flex-col items-center justify-center overflow-hidden rounded-2xl border p-2.5 shadow-inner transition-all",
                    state.type === "CUSTOM" ? "h-56 w-full max-w-[240px]" : "size-48 sm:size-52",
                  )}
                >
                  {state.previewSvg && !hasPreviewError ? (
                    <div className="relative size-full">
                      <Image
                        src={normalizeMediaUrl(state.previewSvg)}
                        alt={t("livePreview")}
                        fill
                        sizes="240px"
                        unoptimized
                        onError={() => setHasPreviewError(true)}
                        className="object-contain p-1"
                      />
                    </div>
                  ) : state.isPreviewLoading ? (
                    <Skeleton className="size-full rounded-xl" />
                  ) : (
                    <div className="text-muted-foreground flex flex-col items-center justify-center gap-1.5 p-3 text-center text-xs">
                      <QrCode className="text-muted-foreground/60 size-16 stroke-1" />
                      <span className="text-muted-foreground text-[11px] leading-tight">
                        {state.type === "CUSTOM" ? t("customQrEmpty") : t("vietQrHint")}
                      </span>
                    </div>
                  )}
                </div>

                {/* Bảng thông tin tài khoản */}
                <div className="border-border bg-muted/30 w-full space-y-2 rounded-xl border p-3 text-xs">
                  {/* Hàng 1: Ngân hàng / Phương thức */}
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      {state.type === "CUSTOM" ? t("previewMethodLabel") : t("previewBankLabel")}
                    </span>
                    <span className="text-foreground max-w-[145px] truncate font-semibold">
                      {state.title ||
                        (state.type === "BANK_TRANSFER" ? state.bankName : t("eWalletFallback"))}
                    </span>
                  </div>

                  {/* Hàng 2: Chủ tài khoản (chỉ hiện khi có nhập) */}
                  {state.accountHolder ? (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">{t("accountHolder")}</span>
                      <span className="text-foreground max-w-[145px] truncate font-semibold uppercase">
                        {state.accountHolder}
                      </span>
                    </div>
                  ) : null}

                  {/* Hàng 3: Số tài khoản */}
                  <div className="border-border flex items-center justify-between border-t pt-2">
                    <span className="text-muted-foreground">{t("accountNumber")}</span>
                    <div className="flex items-center gap-1.5">
                      {state.accountNumber ? (
                        <span className="text-primary font-mono text-xs font-bold">
                          {state.accountNumber}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-[11px] italic">
                          {t("noAccountEntered")}
                        </span>
                      )}
                      <Copy className="text-muted-foreground/70 size-3" />
                    </div>
                  </div>

                  {/* Hàng 4: Lời nhắn (nếu có) */}
                  {state.note ? (
                    <div className="border-border text-muted-foreground truncate border-t pt-1.5 text-[11px] italic">
                      {t("notePrefix")} &ldquo;
                      {state.type === "BANK_TRANSFER" &&
                      !state.note.toLowerCase().startsWith("donate")
                        ? `donate ${state.note}`
                        : state.note}
                      &rdquo;
                    </div>
                  ) : null}
                </div>

                {/* Dòng hướng dẫn ở chân thẻ */}
                <p className="text-muted-foreground mt-3 text-center text-[10px] leading-tight">
                  {state.type === "CUSTOM" ? t("previewScanCustom") : t("previewScanBank")}
                </p>
              </div>
            </div>
          </div>

          <DialogFooter className="mt-4 gap-2 sm:justify-end">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              {t("cancel")}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={
                state.type === "BANK_TRANSFER"
                  ? !state.accountNumber.trim()
                  : !state.title.trim() || !state.customImageUrl
              }
            >
              <Check className="mr-1.5 size-4" />
              <span>{t("saveMethod")}</span>
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
