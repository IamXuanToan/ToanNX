"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { HOME_QUERY_KEYS } from "../../../constants/query-keys";
import { goldPriceService } from "../../../services/gold-price.service";

/**
 * Các giá trị hợp lệ của `gold-crypto`: `chi`, `luong`.
 */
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
    /**
     * Thực hiện `goldPriceService.fetchSnapshot` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `goldPriceService.fetchSnapshot`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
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
