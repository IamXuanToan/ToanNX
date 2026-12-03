"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { useActionLock } from "@/shares/hooks/use-action-lock";

import { useUpdateAttachment } from "../../../hooks/use-update-attachment";
import type { Attachment } from "../../../types/attachment.types";
import { ATTACHMENT_METADATA_MAX_LENGTH } from "../../../constants/attachment-fields";

/**
 * State và hành động cho dialog chỉnh sửa thông tin tệp (tên tệp và alt text).
 *
 * @param file - Tệp đang chỉnh sửa.
 * @param onClose - Callback đóng dialog.
 * @param onSuccess - Callback sau khi cập nhật thành công.
 * @returns State form, cờ xử lý và handler lưu.
 */
export function useAttachmentEditDialog(
  file: Attachment,
  onClose: () => void,
  onSuccess?: (updated: Attachment) => void,
) {
  const t = useTranslations("system.attachment");
  const errorMessage = useApiErrorMessage();
  const mutation = useUpdateAttachment();
  const runAction = useActionLock();

  const [originalName, setOriginalName] = useState(file.originalName);
  const [altText, setAltText] = useState(file.altText ?? "");
  const [nameError, setNameError] = useState<string | null>(null);

  /**
   * Lưu nháp đã kiểm tên, khóa trọn request và callback.
   *
   * @param event - Submit của form con; không được lan về form cha.
   * @returns Promise xử lý validate/request, giữ nháp và báo lỗi khi bị từ chối.
   */
  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    event.stopPropagation();
    return runAction(async () => {
      if (mutation.isPending) return;

      const trimmedName = originalName.trim();
      if (!trimmedName) {
        setNameError(t("fileNameRequired"));
        return;
      }
      if (trimmedName.length > ATTACHMENT_METADATA_MAX_LENGTH) {
        setNameError(t("fileNameMax"));
        return;
      }

      setNameError(null);
      try {
        const updated = await mutation.mutateAsync({
          id: file.id,
          originalName: trimmedName,
          altText: altText.trim(),
        });
        onSuccess?.(updated);
        onClose();
      } catch (error) {
        toast.error(errorMessage(error));
      }
    });
  };

  return {
    originalName,
    /**
     * Sửa tên nháp và xóa lỗi cũ.
     *
     * @param value - Tên người dùng đang nhập.
     */
    setOriginalName: (value: string) => {
      setOriginalName(value);
      if (nameError) setNameError(null);
    },
    altText,
    setAltText,
    nameError,
    setNameError,
    busy: mutation.isPending,
    handleSubmit,
  };
}
