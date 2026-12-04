"use client";

import { getSyncedNow } from "@/shares/lib/server-time";

import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { env } from "@/shares/config/env";
import { useActionLock } from "@/shares/hooks/use-action-lock";
import { UTILITIES_API_ENDPOINTS } from "../../../constants/api-endpoints";
import { DONATION_POPULAR_BANKS } from "../../../constants/donation-qr";
import { legacyDonationQrCodes } from "../../../lib/donation-legacy";

import { useQrBanks } from "../../../hooks/use-qr-banks";
import type { DonationQrItem, QrAccountType } from "../../../types/page.types";

const PREVIEW_DELAY_MS = 250;
const ACCOUNT_NUMBER = /^[0-9A-Za-z]{4,19}$/;

/**
 * Sinh token ngẫu nhiên mật mã học cho webhook SePay (không dùng timestamp dễ đoán).
 *
 * @returns Token UUID/128 bit hoặc chuỗi rỗng khi môi trường không có crypto an toàn.
 */
function generateSecureWebhookToken(): string {
  if (typeof crypto !== "undefined") {
    if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
    if (typeof crypto.getRandomValues === "function") {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    }
  }
  return "";
}

/** Phương thức gốc và callback lưu/đóng nháp QR trong editor. */
export interface UsePageDonationQrDialogProps {
  initialItem?: DonationQrItem | null;
  onSave: (item: DonationQrItem) => void;
  onClose: () => void;
}

/**
 * Hook quản lý trạng thái cho Dialog tạo / sửa mã QR trong trang Quyên góp (Donation):
 * Hỗ trợ phương thức VietQR tự động, phương thức Tùy chỉnh (tải ảnh),
 * cấu hình Webhook SePay trực tiếp cho mã QR và tùy chọn ẩn số tiền nhận được.
 *
 * @param props - Phương thức gốc cùng callback nhận nháp và đóng dialog.
 * @param props.initialItem - Phần tử dùng để điền dữ liệu ban đầu khi mở giao diện.
 * @param props.onSave - Callback lưu dữ liệu hiện tại.
 * @param props.onClose - Callback đóng giao diện hiện tại.
 * @returns State, danh mục ngân hàng, URL xem trước/webhook và các handler sửa/lưu.
 */
export function usePageDonationQrDialog({
  initialItem,
  onSave,
  onClose,
}: UsePageDonationQrDialogProps) {
  const t = useTranslations("utilities.customPages.pages.donationEditor");
  const banks = useQrBanks();
  const runAction = useActionLock();

  const [type, setType] = useState<QrAccountType>(initialItem?.type ?? "BANK_TRANSFER");
  const defaultBank = DONATION_POPULAR_BANKS[0];
  const initialBankBin =
    initialItem?.bankBin ??
    (initialItem
      ? (legacyDonationQrCodes({
          bankName: initialItem.bankName,
          accountNumber: initialItem.accountNumber,
        })[0]?.bankBin ?? "")
      : defaultBank.bin);
  const [title, setTitle] = useState(initialItem?.title ?? defaultBank.shortName);
  const [bankBin, setBankBin] = useState(initialBankBin);
  const [bankName, setBankName] = useState(initialItem?.bankName ?? defaultBank.shortName);
  const [accountNumber, setAccountNumber] = useState(initialItem?.accountNumber ?? "");
  const [accountHolder, setAccountHolder] = useState(initialItem?.accountHolder ?? "");
  const [note, setNote] = useState(initialItem?.note ?? "");
  const [isDefault, setIsDefault] = useState(initialItem?.isDefault ?? false);

  // Cấu hình riêng tư & Webhook SePay trực tiếp theo mã QR
  const [hideAmount, setHideAmount] = useState(initialItem?.hideAmount ?? false);
  const [webhookEnabled, setWebhookEnabled] = useState(initialItem?.webhookEnabled ?? false);
  const [webhookToken, setWebhookToken] = useState<string>(() => {
    if (initialItem?.webhookToken) return initialItem.webhookToken;
    return generateSecureWebhookToken();
  });

  // Ảnh mã QR tùy chỉnh do người dùng tải lên (MoMo, ZaloPay, PayPal, v.v.)
  const [customImageId, setCustomImageId] = useState<string | null>(
    initialItem?.customImageId ?? null,
  );
  const [customImageUrl, setCustomImageUrl] = useState<string | undefined>(
    initialItem?.customImageUrl ??
      (initialItem?.type === "CUSTOM" ? initialItem?.previewSvg : undefined),
  );

  const [previewSvg, setPreviewSvg] = useState<string>(initialItem?.previewSvg ?? "");
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  // Tính toán Webhook URL hoàn chỉnh
  const webhookUrl = useMemo(() => {
    if (!webhookToken) return "";
    return `${env.apiBaseUrl}${UTILITIES_API_ENDPOINTS.donationWebhook(webhookToken)}`;
  }, [webhookToken]);

  /**
   * Sao chép URL backend, báo toast theo kết quả clipboard.
   *
   * @returns Promise sau khi sao chép hoặc báo lỗi.
   */
  const handleCopyWebhookUrl = async () => {
    if (!webhookUrl) return;
    try {
      await navigator.clipboard.writeText(webhookUrl);
      toast.success(t("webhookCopied"));
    } catch {
      toast.error(t("webhookCopyError"));
    }
  };

  /**
   * Bật/tắt webhook trong nháp.
   *
   * @param enabled - Trạng thái mới; bật mới tạo token khi chưa có.
   */
  const handleToggleWebhook = (enabled: boolean) => {
    setWebhookEnabled(enabled);
    if (enabled && !webhookToken) {
      setWebhookToken(generateSecureWebhookToken());
    }
  };

  // Tự động điều chỉnh tiêu đề khi đổi loại
  /**
   * Đổi loại và gợi ý tiêu đề cho bản ghi mới.
   *
   * @param newType - Mã phương thức nhận tiền.
   */
  const handleTypeChange = (newType: QrAccountType) => {
    setType(newType);
    if (!initialItem) {
      if (newType === "BANK_TRANSFER") {
        setTitle(bankName || defaultBank.shortName);
      } else if (newType === "CUSTOM") {
        setTitle(t("momoFallback"));
      }
    }
  };

  // Chọn ngân hàng
  /**
   * Chọn BIN và đồng bộ tên/tiêu đề theo danh mục.
   *
   * @param bin - BIN ngân hàng đang chọn.
   */
  const handleBankChange = (bin: string) => {
    setBankBin(bin);
    const found = banks.data?.find((b) => b.bin === bin);
    if (found) {
      setBankName(found.shortName);
      if (!initialItem) {
        setTitle(found.shortName);
      }
    }
  };

  // Tự động xem trước mã QR SVG realtime
  useEffect(() => {
    const timer = setTimeout(() => {
      const cleanAcc = accountNumber.trim();
      const validAcc = ACCOUNT_NUMBER.test(cleanAcc) ? cleanAcc : "";
      const validHolder = accountHolder.trim();
      const cleanNote = note
        .trim()
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .replace(/đ/gi, "d")
        .slice(0, 25);

      if (type === "BANK_TRANSFER") {
        if (!validAcc || !bankBin) {
          setPreviewSvg("");
          setIsPreviewLoading(false);
          return;
        }
        const bin = bankBin;
        const cleanNoteText = cleanNote
          ? cleanNote.toLowerCase().startsWith("donate")
            ? cleanNote
            : `donate ${cleanNote}`
          : "donate";
        const noteParam = encodeURIComponent(cleanNoteText.slice(0, 30));
        const holderParam = encodeURIComponent(validHolder);
        const vietQrUrl = `https://img.vietqr.io/image/${bin}-${validAcc}-compact2.svg?addInfo=${noteParam}&accountName=${holderParam}`;
        setPreviewSvg(vietQrUrl);
        setIsPreviewLoading(false);
        return;
      }

      if (type === "CUSTOM") {
        setPreviewSvg(customImageUrl || "");
        setIsPreviewLoading(false);
        return;
      }

      setIsPreviewLoading(false);
    }, PREVIEW_DELAY_MS);

    return () => clearTimeout(timer);
  }, [type, bankBin, accountNumber, accountHolder, note, customImageUrl]);

  /**
   * Chặn submit HTML/lan form và lưu một lượt nháp, giữ design/logo khi chỉ sửa thông tin.
   *
   * @param e - Sự kiện gửi form tùy chọn, được hủy trước khi lấy khóa.
   * @returns Promise hoàn tất nhận nháp/đóng hoặc bỏ lượt gửi trùng.
   */
  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    return runAction(() => {
      if (type === "BANK_TRANSFER" && !ACCOUNT_NUMBER.test(accountNumber.trim())) return;
      if (type === "CUSTOM" && (!title.trim() || !customImageUrl)) return;

      const savedItem: DonationQrItem = {
        id: initialItem?.id ?? `qr-${getSyncedNow().getTime()}`,
        type,
        title: title.trim() || (type === "BANK_TRANSFER" ? bankName : t("qrFallback")),
        bankBin: type === "BANK_TRANSFER" ? bankBin : undefined,
        bankName: type === "BANK_TRANSFER" ? bankName : undefined,
        accountNumber: accountNumber.trim(),
        accountHolder: accountHolder.trim().toUpperCase(),
        note: note.trim() || undefined,
        isDefault,
        hideAmount,
        webhookEnabled,
        webhookToken: webhookEnabled ? webhookToken : undefined,
        design: initialItem?.design,
        logoId: initialItem?.logoId,
        logoUrl: initialItem?.logoUrl,
        previewSvg: type === "CUSTOM" ? customImageUrl : previewSvg || undefined,
        customImageId: type === "CUSTOM" ? customImageId : undefined,
        customImageUrl: type === "CUSTOM" ? customImageUrl : undefined,
      };

      onSave(savedItem);
      onClose();
    });
  };

  return {
    banks: banks.data ?? [],
    isBanksLoading: banks.isPending,
    type,
    handleTypeChange,
    title,
    setTitle,
    bankBin,
    handleBankChange,
    bankName,
    accountNumber,
    setAccountNumber,
    accountHolder,
    setAccountHolder,
    note,
    setNote,
    isDefault,
    setIsDefault,
    hideAmount,
    setHideAmount,
    webhookEnabled,
    handleToggleWebhook,
    webhookToken,
    webhookUrl,
    handleCopyWebhookUrl,
    customImageId,
    setCustomImageId,
    customImageUrl,
    setCustomImageUrl,
    previewSvg,
    isPreviewLoading,
    handleSubmit,
  };
}
