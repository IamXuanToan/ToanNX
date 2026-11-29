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

export type PlatformFilters = ListParams & { owner?: string; isActive?: string };

export type PlatformInput = {
  ownerId?: string;
  name?: string;
  code?: string;
  defaultCurrencyId?: string;
  color?: string;
  isActive?: boolean;
  note?: string;
};

/** Ô chọn nền tảng kèm CRUD bằng form nền tảng đang có. */
export type PlatformSelectProps = {
  id?: string;
  value: string;
  onValueChange: (id: string) => void;
  label: string;
  emptyLabel: string;
  ownerId?: string;
  disabled?: boolean;
  invalid?: boolean;
};
