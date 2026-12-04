"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { formatDisplayNumber } from "@/shares/lib/number-format";

import { DEFAULT_DONATION_PREFIX } from "../../../constants/donation-content";

import type { DonationQrItem } from "../../../types/page.types";

/**
 * Hook quản lý sao chép số tài khoản, chọn phương thức thanh toán và chọn/nhập số tiền ủng hộ trên trang Donation.
 *
 * @param qrCodes - Danh sách các phương thức / mã QR nhận tiền.
 * @param fallbackAccountNumber - Số tài khoản dự phòng khi chưa cấu hình danh sách qrCodes.
 * @param minAmount - Số tiền ủng hộ tối thiểu (mặc định 10.000 ₫).
 * @param displayMode - Chế độ hiển thị: "single" (chỉ 1 mã chính mặc định) hoặc "multiple" (nhiều mã).
 * @param transferNotePrefix - Tiền tố do chủ trang đặt, chuỗi rỗng bỏ tiền tố.
 * @param defaultTransferNote - Lời nhắn mặc định của trang, ưu tiên hơn ghi chú riêng của QR.
 * @returns Trạng thái activeQr, copied, số tiền chọn, input số tiền tùy ý và các hàm xử lý.
 */
export function useDonationPageRenderer(
  qrCodes: DonationQrItem[] = [],
  fallbackAccountNumber: string = "",
  minAmount: number = 10000,
  displayMode: string = "multiple",
  transferNotePrefix: string = DEFAULT_DONATION_PREFIX,
  defaultTransferNote: string = "",
) {
  const t = useTranslations("utilities.customPages.donation");

  const [selectedQrId, setSelectedQrId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedNote, setCopiedNote] = useState(false);
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmountText, setCustomAmountText] = useState("");
  const [customNote, setCustomNote] = useState("");
  const [isNoteManuallyEdited, setIsNoteManuallyEdited] = useState(false);

  // Tìm mã mặc định, fallback về mã đầu tiên
  const defaultQr = useMemo(() => qrCodes.find((q) => q.isDefault) ?? qrCodes[0], [qrCodes]);

  // Khi ở chế độ single, luôn ưu tiên hiển thị mã mặc định
  const activeQr = useMemo(() => {
    if (displayMode === "single") {
      return defaultQr;
    }
    if (selectedQrId) {
      return qrCodes.find((q) => q.id === selectedQrId) ?? defaultQr;
    }
    return defaultQr;
  }, [displayMode, selectedQrId, qrCodes, defaultQr]);

  const activeQrId = activeQr?.id ?? "";
  const creatorNote = activeQr?.note;

  // Chỉ tránh lặp khi khớp trọn cụm; "donated" không phải tiền tố "donate".
  const prefix = transferNotePrefix.trim();
  const transferNote = useMemo(() => {
    const note = customNote.trim() || defaultTransferNote.trim() || creatorNote?.trim() || "";
    if (!prefix) return note;
    const lowerNote = note.toLocaleLowerCase();
    const lowerPrefix = prefix.toLocaleLowerCase();
    if (lowerNote === lowerPrefix || lowerNote.startsWith(`${lowerPrefix} `)) return note;
    return [prefix, note].filter(Boolean).join(" ");
  }, [customNote, defaultTransferNote, creatorNote, prefix]);

  const vietQrNote = useMemo(() => {
    return transferNote
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .replace(/đ/gi, "d")
      .replace(/[^a-zA-Z0-9 ]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 30);
  }, [transferNote]);

  const currentAccountNumber = activeQr?.accountNumber || fallbackAccountNumber;

  /** Sao chép tài khoản và báo kết quả qua toast, kể cả lỗi clipboard. */
  const handleCopyAccount = async () => {
    if (!currentAccountNumber) return;
    try {
      await navigator.clipboard.writeText(currentAccountNumber);
      setCopied(true);
      toast.success(t("copySuccess"));
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error(t("copyError"));
    }
  };

  /** Sao chép đúng nội dung trên mã QR và báo kết quả qua toast. */
  const handleCopyNote = async () => {
    if (!vietQrNote) return;
    try {
      await navigator.clipboard.writeText(vietQrNote);
      setCopiedNote(true);
      toast.success(t("copyNoteSuccess"));
      setTimeout(() => setCopiedNote(false), 2500);
    } catch {
      toast.error(t("copyError"));
    }
  };

  /**
   * Chọn hoặc bỏ mức tiền, giữ nguyên lời nhắn đã nhập tay.
   *
   * @param amount - Số tiền gợi ý.
   * @param presetTitle - Nhãn thay lời nhắn khi khách chưa nhập tay.
   */
  const handleSelectPresetAmount = (amount: number, presetTitle?: string | null) => {
    if (selectedAmount === amount) {
      setSelectedAmount(null);
      setCustomAmountText("");
      if (!isNoteManuallyEdited) {
        setCustomNote("");
      }
    } else {
      setSelectedAmount(amount);
      setCustomAmountText(formatDisplayNumber(amount));
      if (!isNoteManuallyEdited) {
        setCustomNote(presetTitle ?? "");
      }
    }
  };

  /**
   * Định dạng số tiền, chỉ áp dụng khi đạt mức tối thiểu.
   *
   * @param raw - Giá trị đang nhập.
   */
  const handleCustomAmountChange = (raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (!digits) {
      setCustomAmountText("");
      setSelectedAmount(null);
      return;
    }
    const num = Number(digits);
    setCustomAmountText(formatDisplayNumber(num));
    if (num >= minAmount) {
      setSelectedAmount(num);
    } else {
      setSelectedAmount(null);
    }
  };

  /** Xóa số tiền và ô nhập đang hiển thị. */
  const handleClearAmount = () => {
    setSelectedAmount(null);
    setCustomAmountText("");
  };

  /**
   * Ghi nhận lời nhắn tay; xóa hết để dùng lại nội dung mặc định.
   *
   * @param text - Lời nhắn khách vừa nhập.
   */
  const handleCustomNoteChange = (text: string) => {
    setCustomNote(text);
    if (!text.trim()) {
      setIsNoteManuallyEdited(false);
    } else {
      setIsNoteManuallyEdited(true);
    }
  };

  const isBelowMin =
    customAmountText.length > 0 &&
    Number(customAmountText.replace(/\D/g, "")) > 0 &&
    Number(customAmountText.replace(/\D/g, "")) < minAmount;

  return {
    prefix,
    activeQrId,
    setActiveQrId: setSelectedQrId,
    activeQr,
    currentAccountNumber,
    copied,
    copiedNote,
    selectedAmount,
    customAmountText,
    customNote,
    isNoteManuallyEdited,
    transferNote,
    vietQrNote,
    isBelowMin,
    handleSelectPresetAmount,
    handleCustomAmountChange,
    handleClearAmount,
    handleCustomNoteChange,
    handleCopyAccount,
    handleCopyNote,
  };
}
