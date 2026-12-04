"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { qrCodeKeys } from "../constants/query-keys";
import { qrCodeService } from "../services/qr-code.service";

const INVALIDATE = [qrCodeKeys.all];

/**
 * Mutation xóa mềm một mã QR.
 *
 * @returns Mutation xóa mã QR.
 */
export function useDeleteQrCode() {
  return useResourceMutation({
    /**
     * Thực hiện `qrCodeService.delete` cho thao tác ghi dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    mutationFn: (id: string) => qrCodeService.delete(id),
    invalidate: INVALIDATE,
    success: "deleted",
  });
}
