import { apiClient } from "@/shares/lib/api/api-client";
import { safeFetch } from "@/shares/lib/api/safe-fetch";
import type { components } from "@/shares/types/api-schema.gen";

import { HOME_API_ENDPOINTS, HOME_EXTERNAL_APIS } from "../constants/api-endpoints";

/**
 * Dữ liệu kết quả tỷ giá mà caller nhận sau khi xử lý.
 */
export type PublicExchangeRateResponse = components["schemas"]["PublicExchangeRateResponse"];
/**
 * Các giá trị hợp lệ của tỷ giá: `schemas`, `PublicExchangeRateItem`.
 */
export type PublicExchangeRateItem = components["schemas"]["PublicExchangeRateItem"];

/**
 * Dữ liệu kết quả tỷ giá mà caller nhận sau khi xử lý.
 */
export interface FrankfurterRatesResponse {
  amount: number;
  base: string;
  date: string;
  rates: Record<string, number>;
}

/**
 * Service lấy bảng tỷ giá chính thống Vietcombank (qua endpoint BE cache Redis)
 * và tỷ giá tham chiếu quốc tế Frankfurter (ECB) phục vụ quy đổi đa quốc gia.
 */
export const exchangeRateService = {
  /**
   * Lấy 20 ngoại tệ từ Vietcombank thông qua endpoint công khai của hệ thống.
   *
   * @param signal - Tín hiệu hủy request từ React Query.
   * @returns Bảng tỷ giá Vietcombank.
   */
  async getVietcombankRates(signal?: AbortSignal): Promise<PublicExchangeRateResponse> {
    const response = await apiClient.get<PublicExchangeRateResponse>(
      HOME_API_ENDPOINTS.publicExchangeRates,
      { signal },
    );
    return response.data;
  },

  /**
   * Lấy tỷ giá tham chiếu quốc tế (Ngân hàng Trung ương Châu Âu - ECB) quy chiếu theo USD.
   *
   * @param signal - Tín hiệu hủy request từ React Query.
   * @returns Bản đồ tỷ giá so với 1 USD; trả null nếu lỗi mạng.
   */
  async getInternationalRates(signal?: AbortSignal): Promise<FrankfurterRatesResponse | null> {
    try {
      const res = await safeFetch(`${HOME_EXTERNAL_APIS.frankfurterLatest}?base=USD`, { signal });
      if (!res.ok) return null;
      return (await res.json()) as FrankfurterRatesResponse;
    } catch {
      return null;
    }
  },
};
