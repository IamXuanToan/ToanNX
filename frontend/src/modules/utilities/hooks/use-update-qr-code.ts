"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { qrCodeKeys } from "../constants/query-keys";
import { qrCodeService } from "../services/qr-code.service";
import type { QrCodeInput } from "../types/qr-code.types";

const INVALIDATE = [qrCodeKeys.all];

/**
 * Mutation sửa thông tin và kiểu dáng mã QR.
 *
 * @param id - Id mã QR.
 * @returns Mutation cập nhật mã QR.
 */
export function useUpdateQrCode(id: string) {
  return useResourceMutation({
    /**
     * Thực hiện `qrCodeService.update` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `qrCodeService.update`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (input: Partial<QrCodeInput>) => qrCodeService.update(id, input),
    invalidate: INVALIDATE,
    toastError: false,
  });
}
