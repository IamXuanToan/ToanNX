"use client";

import { useState } from "react";
import { usePermission } from "@/modules/system/hooks/use-permission";
import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { useActionLock } from "@/shares/hooks/use-action-lock";
import { useDeletePagePath } from "../../../hooks/use-delete-page-path";
import { PAGE_PATH_PERMISSIONS } from "../../../permissions/page-path-permission";
import type { PagePath } from "../../../types/page-path.types";

/**
 * Quản lý đường dẫn từng dòng trong popup chung, giữ lựa chọn của form cha khi sửa/xóa dòng khác.
 *
 * @param paths - Danh mục đường dẫn hiện có.
 * @param value - ID đang chọn ở form cha.
 * @param onChange - Callback chọn mục mới hoặc bỏ mục đã xóa.
 * @returns State popup, ID dòng thao tác và các callback quản lý.
 */
export function usePagePathSelect(
  paths: PagePath[],
  value: string,
  onChange: (value: string) => void,
) {
  const [dialog, setDialog] = useState<"create" | "edit" | null>(null);
  const [editing, setEditing] = useState<PagePath>();
  const [deleting, setDeleting] = useState<PagePath>();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const canRead = usePermission(PAGE_PATH_PERMISSIONS.read);
  const canDelete = usePermission(PAGE_PATH_PERMISSIONS.delete);
  const remove = useDeletePagePath();
  const errorMessage = useApiErrorMessage();
  const runAction = useActionLock();
  /**
   * Xóa đúng dòng một lần, bỏ lựa chọn form cha nếu đang tham chiếu mục vừa xóa.
   *
   * @returns Promise xử lý API; lỗi giữ xác nhận để thử lại.
   */
  const onDelete = () =>
    runAction(async () => {
      if (!deleting || !canDelete) return;
      try {
        await remove.mutateAsync(deleting.id);
        if (deleting.id === value) onChange("");
        setDeleting(undefined);
      } catch (failure) {
        setError(errorMessage(failure));
      }
    });
  return {
    dialog,
    editing,
    deleting,
    setDeleting,
    error,
    canRead,
    canDelete,
    isSaving,
    setIsSaving,
    pending: isSaving || remove.isPending,
    /** Khởi tạo form thêm sạch trong popup, giữ lựa chọn của form cha. */
    openCreate: () => {
      setEditing(undefined);
      setDialog("create");
    },
    /**
     * Mở editor của dòng đã tải.
     *
     * @param id - UUID đường dẫn trong danh mục.
     */
    openEdit: (id: string) => {
      setEditing(paths.find((path) => path.id === id));
      setDialog("edit");
    },
    /**
     * Chốt dòng xóa và bỏ lỗi lần trước.
     *
     * @param id - UUID đường dẫn nguồn.
     */
    openDelete: (id: string) => {
      setError("");
      setDeleting(paths.find((path) => path.id === id));
    },
    /** Đóng popup, không gửi form hoặc thay đổi lựa chọn hiện tại. */
    closeDialog: () => setDialog(null),
    onDelete,
    /**
     * Nhận bản ghi API đã lưu, chỉ chọn mục mới hoặc mục đang được form tham chiếu.
     *
     * @param entry - Đường dẫn vừa lưu thành công.
     */
    onSaved: (entry: PagePath) => {
      setIsSaving(false);
      if (dialog === "create" || editing?.id === value) onChange(entry.id);
      setEditing(undefined);
      setDialog("create");
    },
  };
}
