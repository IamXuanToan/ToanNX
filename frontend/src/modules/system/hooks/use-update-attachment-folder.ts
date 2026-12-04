"use client";

import { useTranslations } from "next-intl";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { attachmentKeys } from "../constants/query-keys";
import { attachmentFolderService } from "../services/attachment-folder.service";

/**
 * Mutation sửa thư mục tệp đính kèm.
 *
 * @returns Mutation cập nhật thư mục.
 */
export function useUpdateAttachmentFolder() {
  const t = useTranslations("system.attachment");
  return useResourceMutation({
    /**
     * Gửi tên/cha mới.
     *
     * @param input - ID và nháp thư mục.
     * @param input.id - Khóa chính bản ghi cần thao tác.
     * @returns Thư mục sau cập nhật.
     */
    mutationFn: ({ id, ...data }: { id: string; name: string; parentId: string | null }) =>
      attachmentFolderService.update(id, data),
    invalidate: [attachmentKeys.all],
    /**
     * Tạo thông báo sau cập nhật.
     *
     * @returns Nội dung toast đã dịch.
     */
    success: () => t("folderSaved"),
    toastError: false,
  });
}
