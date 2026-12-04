"use client";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { attachmentKeys } from "../constants/query-keys";
import { attachmentService } from "../services/attachment.service";
import type { AttachmentUploadInput } from "../types/attachment.types";

/**
 * Quản lý thao tác ghi file đính kèm, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation upload file (nơi gọi tự báo kết quả và lỗi).
 */
export function useUploadAttachment() {
  return useResourceMutation({
    /**
     * Thực hiện `attachmentService.upload` cho thao tác ghi dữ liệu.
     *
     * @param input - Dữ liệu đầu vào của thao tác.
     * @returns Dữ liệu phản hồi của `attachmentService.upload`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    mutationFn: (input: File | AttachmentUploadInput) =>
      attachmentService.upload(input instanceof File ? { file: input } : input),
    invalidate: [attachmentKeys.all],
    success: false,
    toastError: false,
  });
}
