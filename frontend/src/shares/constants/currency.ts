/** Mã và ký hiệu tiền tệ dùng chung ở Frontend. */
export type MoneyCurrency = "VND" | "USD";

/**
 * Cấu hình tiền tệ gồm `VND`, `USD`.
 */
export const CURRENCY_CODES = {
  VND: "VND",
  USD: "USD",
} as const satisfies Record<MoneyCurrency, MoneyCurrency>;

/**
 * Cấu hình tiền tệ gồm `VND`, `USD`.
 */
export const CURRENCY_SYMBOLS = {
  VND: "₫",
  USD: "$",
} as const satisfies Record<MoneyCurrency, string>;

/**
 * Giá trị mặc định của tiền tệ khi người dùng chưa cấu hình riêng.
 */
export const DEFAULT_CURRENCY: MoneyCurrency = CURRENCY_CODES.VND;
