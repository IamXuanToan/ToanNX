"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { qrCodeKeys } from "../constants/query-keys";
import { qrCodeService } from "../services/qr-code.service";
import type { QrCodeInput } from "../types/qr-code.types";

const INVALIDATE = [qrCodeKeys.all];

/**
 * Mutation tạo mã QR mới.
 *
 * @returns Mutation tạo mã QR.
 */
export function useCreateQrCode() {
  return useResourceMutation({
    /**
     * Thực hiện `qrCodeService.create` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `qrCodeService.create`; lỗi API được chuyển tới cơ chế xử lý lỗi của
     * React Query.
     */
    mutationFn: (input: QrCodeInput) => qrCodeService.create(input),
    invalidate: INVALIDATE,
    toastError: false,
  });
}
