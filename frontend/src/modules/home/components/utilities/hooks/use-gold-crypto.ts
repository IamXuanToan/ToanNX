"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { HOME_QUERY_KEYS } from "../../../constants/query-keys";
import { goldPriceService } from "../../../services/gold-price.service";

export type GoldUnit = "chi" | "luong";

/**
 * Hook tải bảng giá vàng (Vang.today) và quản lý đơn vị hiển thị (Chỉ / Lượng).
 * Cache React Query 15 phút để tiết kiệm request.
 *
 * @returns Dữ liệu giá vàng, đơn vị đang chọn (`chi` mặc định | `luong`), trạng thái tải và hàm làm mới.
 */
export function useGoldCrypto() {
  const [unit, setUnit] = useState<GoldUnit>("chi");

  const query = useQuery({
    queryKey: HOME_QUERY_KEYS.goldAndCrypto,
    queryFn: ({ signal }) => goldPriceService.fetchSnapshot(signal),
    staleTime: 15 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  return {
    unit,
    setUnit,
    snapshot: query.data ?? null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
  };
}
