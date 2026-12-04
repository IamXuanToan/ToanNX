"use client";

import { useTranslations } from "next-intl";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { attachmentKeys } from "../constants/query-keys";
import { attachmentService } from "../services/attachment.service";
import type { Attachment, AttachmentVisibility } from "../types/attachment.types";

/**
 * Chuyển tệp giữa hai kho có kiểm quyền và chính sách loại tệp ở backend.
 *
 * @returns Mutation đổi chế độ xem, giữ ID và làm mới cache thư viện.
 */
export function useSetAttachmentVisibility() {
  const t = useTranslations("system.attachment");
  return useResourceMutation({
    /**
     * Gửi yêu cầu chuyển kho.
     *
     * @param input - ID tệp và chế độ xem mới.
     * @param input.id - Khóa chính bản ghi cần thao tác.
     * @param input.visibility - Chế độ file công khai hoặc riêng tư theo contract của nơi sử dụng.
     * @returns Metadata sau chuyển kho.
     */
    mutationFn: ({
      id,
      visibility,
    }: {
      id: string;
      visibility: AttachmentVisibility;
    }): Promise<Attachment> => attachmentService.setVisibility(id, visibility),
    invalidate: [attachmentKeys.all],
    /**
     * Tạo thông báo theo chế độ mới.
     *
     * @param updated - Tệp đã chuyển kho.
     * @returns Nội dung toast đã dịch.
     */
    success: (updated: Attachment) =>
      t(updated.visibility === "private" ? "madePrivate" : "madePublic"),
  });
}
