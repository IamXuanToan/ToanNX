import { safeFetch } from "@/shares/lib/api/safe-fetch";

import { HOME_EXTERNAL_APIS } from "../constants/api-endpoints";

/**
 * Dữ liệu gồm `code`, `name`, `buy`, `sell`, `changeBuy`, `changeSell`, `currency`, dùng trong phần xử lý tương ứng của module.
 */
export interface GoldPriceEntry {
  code: string;
  name: string;
  buy: number;
  sell: number;
  changeBuy: number;
  changeSell: number;
  currency: string;
}

/**
 * Dữ liệu gồm `goldTime`, `goldDate`, `goldItems`, `goldError`, dùng trong phần xử lý tương ứng của module.
 */
export interface GoldPriceSnapshot {
  goldTime: string | null;
  goldDate: string | null;
  goldItems: GoldPriceEntry[];
  goldError: boolean;
}

/**
 * Service lấy bảng giá vàng trong nước (VNĐ/lượng) và thế giới (XAU/USD per oz) từ Vang.today.
 */
export const goldPriceService = {
  /**
   * Tải bảng giá vàng mới nhất từ Vang.today.
   *
   * @param signal - Tín hiệu hủy request từ React Query.
   * @returns Dữ liệu bảng giá vàng kèm cờ lỗi.
   */
  async fetchSnapshot(signal?: AbortSignal): Promise<GoldPriceSnapshot> {
    try {
      const res = await safeFetch(HOME_EXTERNAL_APIS.vangTodayPrices, { signal });
      if (!res.ok) {
        return { goldTime: null, goldDate: null, goldItems: [], goldError: true };
      }
      const json = (await res.json()) as {
        time?: string;
        date?: string;
        prices?: Record<
          string,
          {
            name?: string;
            buy?: number;
            sell?: number;
            change_buy?: number;
            change_sell?: number;
            currency?: string;
          }
        >;
      };

      const goldItems = Object.entries(json.prices ?? {}).map(([code, item]) => ({
        code,
        name: item.name ?? code,
        buy: Number(item.buy ?? 0),
        sell: Number(item.sell ?? 0),
        changeBuy: Number(item.change_buy ?? 0),
        changeSell: Number(item.change_sell ?? 0),
        currency: item.currency ?? "VND",
      }));

      return {
        goldTime: json.time ?? null,
        goldDate: json.date ?? null,
        goldItems,
        goldError: false,
      };
    } catch {
      return { goldTime: null, goldDate: null, goldItems: [], goldError: true };
    }
  },
};
