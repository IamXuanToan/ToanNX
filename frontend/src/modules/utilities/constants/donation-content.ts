/** Các đoạn chữ công khai chủ trang có thể thay thế; thiếu khóa dùng bản dịch mặc định. */
export const DONATION_TEXT_KEYS = [
  "selectMethod",
  "vietQrHint",
  "transferNoteLabel",
  "transferNotePlaceholder",
  "customAmountLabel",
  "suggestedAmountTitle",
  "scanToPay",
  "scanToPayCustom",
] as const;

/** Tiền tố tương thích với các trang Donate đã tạo trước khi có cấu hình. */
export const DEFAULT_DONATION_PREFIX = "donate";
