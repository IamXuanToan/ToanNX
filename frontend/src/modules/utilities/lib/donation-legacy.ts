import { DONATION_POPULAR_BANKS, DONATION_QR_DEFAULT_DESIGN } from "../constants/donation-qr";
import type { DonationContentConfig, DonationQrItem } from "../types/page.types";

/**
 * Chuyển tài khoản cấu hình cũ thành một phương thức, không tự đặt người nhận/ngân hàng.
 *
 * @param value - bankAccount hoặc bank_account từ nội dung Page cũ.
 * @returns Phương thức cũ khi có số tài khoản; ngân hàng chưa nhận diện giữ BIN trống để không tạo QR sai.
 */
export function legacyDonationQrCodes(value: unknown): DonationQrItem[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  const raw = value as Record<string, unknown>;
  const account = raw.accountNumber ?? raw.account_number;
  const accountNumber =
    typeof account === "string"
      ? account.trim()
      : typeof account === "number" && Number.isFinite(account)
        ? String(account)
        : "";
  if (!accountNumber) return [];
  const name = raw.bankName ?? raw.bank_name;
  const holder = raw.accountHolder ?? raw.account_holder;
  const bankName = typeof name === "string" ? name.trim() : "";
  const bank = DONATION_POPULAR_BANKS.find(
    (item) => item.shortName.toLowerCase() === bankName.toLowerCase(),
  );
  return [
    {
      id: "qr-default-legacy",
      type: "BANK_TRANSFER",
      title: bankName,
      bankName,
      bankBin: bank?.bin,
      accountNumber,
      accountHolder: typeof holder === "string" ? holder : "",
      isDefault: true,
      design: { ...DONATION_QR_DEFAULT_DESIGN },
    },
  ];
}

/**
 * Đồng bộ ngược tài khoản mặc định cho client cũ mà không giữ người nhận đã xóa/khác loại.
 *
 * @param item - Phương thức mặc định sau thay đổi; undefined khi danh sách rỗng.
 * @returns Thông tin tài khoản cũ cho chuyển khoản hợp lệ, undefined cho danh sách trống/QR tùy chỉnh.
 */
export function legacyDonationBankAccount(
  item: DonationQrItem | undefined,
): DonationContentConfig["bankAccount"] {
  if (!item || item.type !== "BANK_TRANSFER" || !item.accountNumber.trim()) return undefined;
  return {
    bankName: item.bankName || item.title,
    accountNumber: item.accountNumber,
    accountHolder: item.accountHolder,
  };
}
