"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { qrCodeKeys } from "../constants/query-keys";
import { qrCodeService } from "../services/qr-code.service";
import type { QrPreviewInput } from "../types/qr-code.types";

/**
 * Xem trước mã QR (giữ ảnh cũ trong khi đang kết xuất ảnh mới).
 *
 * @param input - Dữ liệu đã ổn định của mã QR (đã debounce).
 * @param enabled - Cho phép gọi API xem trước hay không (tắt khi đang chỉ xem).
 * @returns Truy vấn React Query dữ liệu xem trước mã QR.
 */
export function useQrPreview(input: QrPreviewInput | null, enabled = true) {
  return useQuery({
    queryKey: qrCodeKeys.preview(input ?? {}),
    /**
     * Thực hiện `qrCodeService.preview` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `qrCodeService.preview`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    queryFn: ({ signal }) => qrCodeService.preview(input!, signal),
    enabled: input !== null && enabled,
    placeholderData: keepPreviousData,
    retry: false,
  });
}
