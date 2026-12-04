"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { qrCodeKeys } from "../constants/query-keys";
import { qrCodeService } from "../services/qr-code.service";

const INVALIDATE = [qrCodeKeys.all];

/**
 * Mutation xóa mềm nhiều mã QR hàng loạt.
 *
 * @returns Mutation xóa nhiều mã QR.
 */
export function useBulkDeleteQrCodes() {
  return useResourceMutation({
    /**
     * Thực hiện `qrCodeService.bulkDelete` cho thao tác ghi dữ liệu.
     *
     * @param ids - Danh sách khóa chính các bản ghi được chọn.
     * @returns Dữ liệu phản hồi của `qrCodeService.bulkDelete`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: (ids: string[]) => qrCodeService.bulkDelete(ids),
    invalidate: INVALIDATE,
    success: "bulkDeleted",
  });
}
