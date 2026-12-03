"use client";

import { useQuery } from "@tanstack/react-query";

import { qrCodeKeys } from "../constants/query-keys";
import { qrCodeService } from "../services/qr-code.service";

/**
 * Lấy chi tiết một mã QR theo id.
 *
 * @param id - Id mã QR.
 * @returns Truy vấn React Query chi tiết mã QR.
 */
export function useQrCode(id: string) {
  return useQuery({
    queryKey: qrCodeKeys.detail(id),
    /**
     * Thực hiện `qrCodeService.get` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `qrCodeService.get`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => qrCodeService.get(id, signal),
  });
}
