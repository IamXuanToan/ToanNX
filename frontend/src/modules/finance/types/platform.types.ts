import type { ListParams } from "@/shares/types/api.types";

/** Nền tảng (BE `PlatformResponseSerializer`); `currentTax` là mốc áp dụng hôm nay. */
export type Platform = {
  id: string;
  name: string;
  code: string;
  defaultCurrencyId: string;
  defaultCurrencyCode: string;
  color: string;
  isActive: boolean;
  note: string;
  currentTax: { effectiveFrom: string; taxWithheld: boolean; rate: string } | null;
  createdAt: string;
  updatedAt: string;
};

/**
 * Tham số lọc, tìm kiếm hoặc phân trang của nền tảng thu nhập.
 */
export type PlatformFilters = ListParams & { owner?: string; isActive?: string };

/**
 * Dữ liệu đầu vào dùng khi gửi thao tác nền tảng thu nhập tới API.
 */
export type PlatformInput = {
  ownerId?: string;
  name?: string;
  code?: string;
  defaultCurrencyId?: string;
  color?: string;
  isActive?: boolean;
  note?: string;
};
