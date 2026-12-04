"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useActionLock } from "@/shares/hooks/use-action-lock";

import { getPathname } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

import { SYSTEM_ROUTES } from "../../../constants/routes";

import { useSetAttachmentVisibility } from "../../../hooks/use-set-attachment-visibility";
import type { Attachment, AttachmentVisibility } from "../../../types/attachment.types";
import { useAttachmentEditDialog } from "./use-attachment-edit-dialog";

/**
 * Thuộc tính đầu vào của hook `useAttachmentDetailDialog`.
 */
export interface UseAttachmentDetailDialogProps {
  /** Tệp ban đầu cần xem hoặc sửa thông tin */
  file: Attachment;
  /** Callback được gọi khi tệp được cập nhật thành công */
  onUpdated?: (updated: Attachment) => void;
}

/**
 * Hook điều khiển toàn bộ logic hiển thị, sao chép URL/tên và chỉnh sửa inline tên/alt text của tệp trong dialog chi tiết.
 *
 * @param props - Thuộc tính `UseAttachmentDetailDialogProps`.
 * @param props.file - Tệp ban đầu cần xem hoặc sửa thông tin
 * @param props.onUpdated - Callback được gọi khi tệp được cập nhật thành công
 * @returns State của tệp, trạng thái inline edit, trạng thái clipboard và các hàm xử lý sự kiện tương ứng.
 */
export function useAttachmentDetailDialog({ file, onUpdated }: UseAttachmentDetailDialogProps) {
  const t = useTranslations("system.attachment");
  const visibilityMutation = useSetAttachmentVisibility();
  const runVisibility = useActionLock();
  const runCopy = useActionLock();
  const [pendingVisibility, setPendingVisibility] = useState<AttachmentVisibility | null>(null);

  const [currentFile, setCurrentFile] = useState<Attachment>(file);
  const [isEditing, setIsEditing] = useState(false);
  const [isImageEditing, setIsImageEditing] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const copyResetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);
  /**
   * Nạp metadata đã lưu và báo caller.
   *
   * @param updated - Tệp do API trả về.
   */
  const handleFileUpdated = (updated: Attachment) => {
    setCurrentFile(updated);
    onUpdated?.(updated);
  };
  const edit = useAttachmentEditDialog(currentFile, () => setIsEditing(false), handleFileUpdated);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      // Không giữ timer hoặc tạo feedback muộn khi dialog đã bị tháo khỏi cây UI.
      if (copyResetTimer.current) clearTimeout(copyResetTimer.current);
    };
  }, []);
  const locale = useLocale() as AppLocale;
  // File riêng tư chia sẻ bằng trang kiểm quyền `/tep/{id}` (báo "không có quyền" thay vì lỗi API thô).
  const shareUrl =
    currentFile.visibility === "private" && typeof window !== "undefined"
      ? `${window.location.origin}${getPathname({ href: SYSTEM_ROUTES.fileAccess(currentFile.id), locale })}`
      : currentFile.url;

  /**
   * Sao chép URL và chỉ xác nhận sau khi clipboard thành công.
   *
   * @returns Promise hoàn tất; lỗi clipboard có thông báo và không tạo trạng thái thành công giả.
   */
  const handleCopyUrl = () =>
    runCopy(async () => {
      if (copyResetTimer.current) clearTimeout(copyResetTimer.current);
      setCopiedUrl(false);
      try {
        await navigator.clipboard.writeText(shareUrl);
        if (!mounted.current) return;
        setCopiedUrl(true);
        copyResetTimer.current = setTimeout(() => setCopiedUrl(false), 2000);
      } catch {
        if (mounted.current) toast.error(t("copyFailed"));
      }
    });

  /** Mở nháp từ metadata hiện tại, bỏ nháp của lần sửa trước. */
  const handleStartEdit = () => {
    edit.setOriginalName(currentFile.originalName);
    edit.setAltText(currentFile.altText || "");
    edit.setNameError(null);
    setIsEditing(true);
  };

  /** Hủy nháp, phục hồi metadata hiện tại và trở lại chế độ xem. */
  const handleCancelEdit = () => {
    edit.setOriginalName(currentFile.originalName);
    edit.setAltText(currentFile.altText || "");
    edit.setNameError(null);
    setIsEditing(false);
  };

  /**
   * Xác nhận đổi kho một lần, giữ lựa chọn khi mutation báo lỗi.
   *
   * @returns Promise request và callback; mutation hiển thị lỗi qua toast chung.
   */
  const confirmVisibility = () =>
    runVisibility(async () => {
      if (!pendingVisibility || visibilityMutation.isPending) return;
      try {
        const updated = await visibilityMutation.mutateAsync({
          id: currentFile.id,
          visibility: pendingVisibility,
        });
        handleFileUpdated(updated);
        setPendingVisibility(null);
      } catch {
        // Lỗi được báo qua toast của useSetAttachmentVisibility
      }
    });

  return {
    currentFile,
    setCurrentFile,
    shareUrl,
    isEditing,
    isImageEditing,
    setIsImageEditing,
    editName: edit.originalName,
    setEditName: edit.setOriginalName,
    editAlt: edit.altText,
    setEditAlt: edit.setAltText,
    nameError: edit.nameError,
    setNameError: edit.setNameError,
    copiedUrl,
    isSaving: edit.busy,
    handleCopyUrl,
    handleStartEdit,
    handleCancelEdit,
    handleSaveEdit: edit.handleSubmit,
    pendingVisibility,
    setPendingVisibility,
    confirmVisibility,
    isChangingVisibility: visibilityMutation.isPending,
  };
}
