"use client";

import { useQuery } from "@tanstack/react-query";

import { qrCodeKeys } from "../constants/query-keys";
import { qrCodeService } from "../services/qr-code.service";

/**
 * Lấy danh mục ngân hàng hỗ trợ VietQR (dữ liệu tĩnh trong phiên).
 *
 * @returns Truy vấn React Query danh mục ngân hàng.
 */
export function useQrBanks() {
  return useQuery({
    queryKey: qrCodeKeys.banks(),
    /**
     * Thực hiện `qrCodeService.banks` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `qrCodeService.banks`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => qrCodeService.banks(signal),
    staleTime: Infinity,
  });
}
