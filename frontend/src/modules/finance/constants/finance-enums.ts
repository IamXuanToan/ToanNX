/** Giá trị enum khớp BE (`Income.TaxStatus`, `RateSource`, `Invoice.DocType`...). */
export const TAX_STATUSES = [
  "WITHHELD",
  "NOT_WITHHELD",
  "NO_RATE",
  "UNCLASSIFIED",
  "PENDING",
] as const;
/**
 * Các mã `finance-enums` được phép sử dụng: `MANUAL`, `SEPAY`.
 */
export const INCOME_SOURCES = ["MANUAL", "SEPAY"] as const;
/**
 * Các mã `finance-enums` được phép sử dụng: `BASE`, `API`, `MANUAL`, `BANK_ACTUAL`.
 */
export const RATE_SOURCES = ["BASE", "API", "MANUAL", "BANK_ACTUAL"] as const;
/**
 * Các mã `finance-enums` được phép sử dụng: `API`, `MANUAL`.
 */
export const MANUAL_RATE_SOURCES = ["API", "MANUAL"] as const;
/**
 * Các mã `finance-enums` được phép sử dụng: `WITHHOLDING_CERTIFICATE`, `INVOICE`, `STATEMENT`, `CONTRACT`, `OTHER`.
 */
export const DOC_TYPES = [
  "WITHHOLDING_CERTIFICATE",
  "INVOICE",
  "STATEMENT",
  "CONTRACT",
  "OTHER",
] as const;
/**
 * Các mã `finance-enums` được phép sử dụng: `NEW`, `EXISTS`, `CHANGED`, `INVALID`.
 */
export const PREVIEW_STATUSES = ["NEW", "EXISTS", "CHANGED", "INVALID"] as const;
