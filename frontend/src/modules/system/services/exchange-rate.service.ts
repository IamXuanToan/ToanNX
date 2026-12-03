import { apiClient } from "@/shares/lib/api/api-client";
import { createCrudService } from "@/shares/lib/api/create-crud-service";

import { SYSTEM_API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  ExchangeRate,
  ExchangeRateFilters,
  ExchangeRateInput,
  ResolvedRate,
} from "../types/currency.types";

const crud = createCrudService<
  ExchangeRate,
  ExchangeRateFilters,
  ExchangeRateInput,
  ExchangeRateInput,
  ExchangeRate
>(SYSTEM_API_ENDPOINTS.exchangeRates);

/** Service tỷ giá (BE `system/services/exchange_rate_service.py`). */
export const exchangeRateService = {
  ...crud,

  /**
   * Thực hiện thao tác `resolve` trên API tỷ giá, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param currencyId - Ngoại tệ.
   * @param date - Ngày (YYYY-MM-DD).
   * @param signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
   * @returns Tỷ giá Vietcombank dùng cho
   * ngày.
   */
  async resolve(currencyId: string, date: string, signal?: AbortSignal): Promise<ResolvedRate> {
    return (
      await apiClient.get<ResolvedRate>(SYSTEM_API_ENDPOINTS.exchangeRateResolve, {
        query: { currencyId, date },
        signal,
      })
    ).data;
  },

  /**
   * Thực hiện thao tác `fetch` trên API tỷ giá, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param currencyId - Khóa chính tiền tệ liên quan.
   * @param date - Ngày hoặc mốc thời gian cần xử lý.
   * @returns Dòng tỷ giá vừa lấy lại từ API.
   */
  async fetch(currencyId: string, date: string): Promise<ExchangeRate> {
    return (
      await apiClient.post<ExchangeRate>(SYSTEM_API_ENDPOINTS.exchangeRateFetch, {
        currencyId,
        date,
      })
    ).data;
  },
};
