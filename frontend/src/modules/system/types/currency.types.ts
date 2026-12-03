import type { ListParams } from "@/shares/types/api.types";

/** Tiền tệ (BE `CurrencyResponseSerializer`). */
export type Currency = {
  id: string;
  code: string;
  name: string;
  symbol: string;
  decimalPlaces: number;
  isBase: boolean;
  isActive: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
};

/**
 * Dữ liệu đầu vào dùng khi gửi thao tác tiền tệ tới API.
 */
export type CurrencyInput = {
  code?: string;
  name?: string;
  symbol?: string;
  decimalPlaces?: number;
  isActive?: boolean;
  position?: number;
};

/** Tỷ giá (BE `ExchangeRateResponseSerializer`). */
export type ExchangeRate = {
  id: string;
  currencyId: string;
  currencyCode: string;
  rateDate: string;
  rate: string;
  source: "VIETCOMBANK_TRANSFER_BUY" | "MANUAL";
  fetchedAt: string | null;
  note: string;
  createdAt: string;
  updatedAt: string;
};

/**
 * Tham số lọc, tìm kiếm hoặc phân trang của tiền tệ.
 */
export type ExchangeRateFilters = ListParams & {
  currency?: string;
  source?: string;
  dateFrom?: string;
  dateTo?: string;
};

/**
 * Dữ liệu đầu vào dùng khi gửi thao tác tiền tệ tới API.
 */
export type ExchangeRateInput = {
  currencyId?: string;
  rateDate?: string;
  rate?: string;
  note?: string;
};

/** Tỷ giá dùng cho một ngày (`rateDate` có thể sớm hơn ngày hỏi). */
export type ResolvedRate = { rate: string; rateDate: string; rateSource: string };
