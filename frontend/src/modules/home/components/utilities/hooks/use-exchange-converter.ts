"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocale } from "next-intl";

import { normalizeSearchText } from "@/shares/lib/search-text";

import { HOME_QUERY_KEYS } from "../../../constants/query-keys";
import {
  exchangeRateService,
  type PublicExchangeRateItem,
} from "../../../services/exchange-rate.service";

/**
 * Các giá trị hợp lệ của `exchange-converter`: `sell`, `transfer`, `cash`.
 */
export type VcbRateType = "sell" | "transfer" | "cash";

/**
 * Dữ liệu gồm `code`, `name`, `vndPerUnit`, `source`, dùng trong phần xử lý tương ứng của module.
 */
export interface CurrencyOption {
  code: string;
  name: string;
  vndPerUnit: number;
  source: "Vietcombank" | "ECB (Frankfurter)";
}

/**
 * Lấy tên hiển thị ngoại tệ theo ngôn ngữ hiện tại (mặc định tiếng Việt qua `Intl.DisplayNames`).
 *
 * @param code - Mã tiền tệ ISO 4217 (ví dụ `USD`, `EUR`).
 * @param fallbackName - Tên dự phòng từ nguồn API.
 * @param locale - Mã ngôn ngữ ứng dụng (`vi` | `en`).
 * @returns Tên ngoại tệ bản địa hóa, viết hoa chữ cái đầu.
 */
export function resolveCurrencyDisplayName(
  code: string,
  fallbackName: string,
  locale: string,
): string {
  try {
    const formatter = new Intl.DisplayNames([locale], { type: "currency" });
    const localized = formatter.of(code);
    if (localized && localized !== code) {
      return localized.charAt(0).toUpperCase() + localized.slice(1);
    }
  } catch {
    // Trình duyệt cũ không hỗ trợ Intl.DisplayNames
  }
  return fallbackName || code;
}

/**
 * Đọc giá trị số của một dòng tỷ giá Vietcombank theo loại giá ưu tiên.
 *
 * @param item - Dòng ngoại tệ từ Vietcombank.
 * @param rateType - Loại giá (`sell` | `transfer` | `cash`).
 * @returns Số VND trên 1 đơn vị ngoại tệ; 0 nếu không có giá.
 */
function pickVcbRate(item: PublicExchangeRateItem, rateType: VcbRateType): number {
  const primary = Number.parseFloat(item[rateType] || "0");
  if (Number.isFinite(primary) && primary > 0) return primary;
  const fallback = Number.parseFloat(item.sell || item.transfer || item.cash || "0");
  return Number.isFinite(fallback) && fallback > 0 ? fallback : 0;
}

/**
 * Hook quản lý bảng tỷ giá Vietcombank + tỷ giá tham chiếu quốc tế (ECB), tìm kiếm ngoại tệ
 * và tính quy đổi đa quốc gia.
 *
 * @returns Danh sách ngoại tệ, kết quả quy đổi, tỷ giá đơn vị, danh sách đã lọc và hàm thao tác.
 */
export function useExchangeConverter() {
  const locale = useLocale();
  const [amountInput, setAmountInput] = useState<string>("100");
  const [fromCurrency, setFromCurrency] = useState<string>("USD");
  const [toCurrency, setToCurrency] = useState<string>("VND");
  const [rateType, setRateType] = useState<VcbRateType>("sell");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const vcbQuery = useQuery({
    queryKey: HOME_QUERY_KEYS.publicExchangeRates,
    /**
     * Thực hiện `exchangeRateService.getVietcombankRates` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `exchangeRateService.getVietcombankRates`; lỗi API được chuyển tới cơ
     * chế xử lý lỗi của React Query.
     */
    queryFn: ({ signal }) => exchangeRateService.getVietcombankRates(signal),
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  });

  const ecbQuery = useQuery({
    queryKey: HOME_QUERY_KEYS.frankfurterRates,
    /**
     * Thực hiện `exchangeRateService.getInternationalRates` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `exchangeRateService.getInternationalRates`; lỗi API được chuyển tới
     * cơ chế xử lý lỗi của React Query.
     */
    queryFn: ({ signal }) => exchangeRateService.getInternationalRates(signal),
    staleTime: 60 * 60 * 1000,
    gcTime: 120 * 60 * 1000,
  });

  const currencyOptions = useMemo<CurrencyOption[]>(() => {
    const map = new Map<string, CurrencyOption>();
    map.set("VND", {
      code: "VND",
      name: resolveCurrencyDisplayName("VND", "Việt Nam Đồng", locale),
      vndPerUnit: 1,
      source: "Vietcombank",
    });

    const vcbItems = vcbQuery.data?.items ?? [];
    for (const item of vcbItems) {
      const rate = pickVcbRate(item, rateType);
      if (rate > 0) {
        map.set(item.code, {
          code: item.code,
          name: resolveCurrencyDisplayName(item.code, item.name, locale),
          vndPerUnit: rate,
          source: "Vietcombank",
        });
      }
    }

    const usdInVnd = map.get("USD")?.vndPerUnit ?? 0;
    const ecbRates = ecbQuery.data?.rates ?? {};
    if (usdInVnd > 0) {
      for (const [code, perUsd] of Object.entries(ecbRates)) {
        if (!map.has(code) && perUsd > 0) {
          map.set(code, {
            code,
            name: resolveCurrencyDisplayName(code, code, locale),
            vndPerUnit: usdInVnd / perUsd,
            source: "ECB (Frankfurter)",
          });
        }
      }
    }

    return Array.from(map.values());
  }, [vcbQuery.data, ecbQuery.data, rateType, locale]);

  const unitRate = useMemo(() => {
    const from = currencyOptions.find((c) => c.code === fromCurrency);
    const to = currencyOptions.find((c) => c.code === toCurrency);
    if (!from || !to || to.vndPerUnit <= 0) return null;
    return from.vndPerUnit / to.vndPerUnit;
  }, [fromCurrency, toCurrency, currencyOptions]);

  const convertedAmount = useMemo(() => {
    const amount = Number.parseFloat(amountInput);
    if (!Number.isFinite(amount) || amount < 0 || unitRate === null) return null;
    return amount * unitRate;
  }, [amountInput, unitRate]);

  const filteredVcbItems = useMemo(() => {
    const items = vcbQuery.data?.items ?? [];
    const normalizedQuery = normalizeSearchText(searchQuery.trim());
    if (!normalizedQuery) return items;
    return items.filter((item) => {
      const displayName = resolveCurrencyDisplayName(item.code, item.name, locale);
      return (
        normalizeSearchText(item.code).includes(normalizedQuery) ||
        normalizeSearchText(displayName).includes(normalizedQuery)
      );
    });
  }, [vcbQuery.data, searchQuery, locale]);

  /**
   * Đổi chỗ tiền tệ nguồn và đích của bộ quy đổi.
   */
  const swapCurrencies = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  return {
    amountInput,
    setAmountInput,
    fromCurrency,
    setFromCurrency,
    toCurrency,
    setToCurrency,
    rateType,
    setRateType,
    searchQuery,
    setSearchQuery,
    swapCurrencies,
    currencyOptions,
    unitRate,
    convertedAmount,
    filteredVcbItems,
    vcbData: vcbQuery.data ?? null,
    isLoading: vcbQuery.isLoading,
    isFetching: vcbQuery.isFetching || ecbQuery.isFetching,
    isError: vcbQuery.isError,
    /**
     * Yêu cầu tải lại dữ liệu truy vấn hiện tại.
     */
    refetch: () => {
      void vcbQuery.refetch();
      void ecbQuery.refetch();
    },
  };
}
