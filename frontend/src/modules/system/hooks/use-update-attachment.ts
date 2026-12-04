"use client";

import { useTranslations } from "next-intl";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { attachmentKeys } from "../constants/query-keys";
import { attachmentService } from "../services/attachment.service";
import type { Attachment, UpdateAttachmentInput } from "../types/attachment.types";

/**
 * Mutation cập nhật thông tin tệp (đổi tên, văn bản thay thế alt text, chuyển thư mục).
 *
 * @returns Mutation cập nhật tệp.
 */
export function useUpdateAttachment() {
  const t = useTranslations("system.attachment");
  return useResourceMutation({
    /**
     * Gửi metadata mới.
     *
     * @param data - ID tệp và các trường thay đổi.
     * @param data.id - Khóa chính bản ghi cần thao tác.
     * @returns Metadata tệp đã lưu.
     */
    mutationFn: ({ id, ...input }: { id: string } & UpdateAttachmentInput): Promise<Attachment> =>
      attachmentService.update(id, input),
    invalidate: [attachmentKeys.all],
    /**
     * Tạo thông báo sau cập nhật.
     *
     * @returns Nội dung toast đã dịch.
     */
    success: () => t("fileUpdated"),
    toastError: false,
  });
}
