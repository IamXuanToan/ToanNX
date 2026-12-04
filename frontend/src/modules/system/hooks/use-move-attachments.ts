"use client";

import { useTranslations } from "next-intl";

import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";

import { attachmentKeys } from "../constants/query-keys";
import { attachmentService } from "../services/attachment.service";

/**
 * Mutation chuyển nhóm file, không sửa đường dẫn storage hoặc URL.
 *
 * @returns Mutation di chuyển tệp đính kèm sang thư mục khác.
 */
export function useMoveAttachments() {
  const t = useTranslations("system.attachment");
  return useResourceMutation({
    /**
     * Gửi lô tệp và đích cùng chủ.
     *
     * @param input - ID tệp và thư mục, null để bỏ phân loại.
     * @param input.ids - Danh sách khóa chính các bản ghi được chọn.
     * @param input.folderId - Khóa chính thư mục liên quan.
     * @returns Số tệp đã chuyển.
     */
    mutationFn: ({ ids, folderId }: { ids: string[]; folderId: string | null }) =>
      attachmentService.move(ids, folderId),
    invalidate: [attachmentKeys.all],
    /**
     * Tạo thông báo sau chuyển.
     *
     * @param count - Số tệp đã chuyển.
     * @returns Nội dung toast đã dịch.
     */
    success: (count) => t("filesMoved", { count }),
  });
}
