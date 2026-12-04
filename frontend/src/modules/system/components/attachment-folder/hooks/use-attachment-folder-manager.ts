"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useApiErrorMessage } from "@/shares/hooks/use-api-error-message";
import { useActionLock } from "@/shares/hooks/use-action-lock";
import { isApiError } from "@/shares/lib/api/api-error";
import { useCurrentUser } from "@/modules/system/hooks/use-current-user";

import { useAttachmentFolders } from "../../../hooks/use-attachment-folders";
import { useCreateAttachmentFolder } from "../../../hooks/use-create-attachment-folder";
import { useDeleteAttachmentFolder } from "../../../hooks/use-delete-attachment-folder";
import { useUpdateAttachmentFolder } from "../../../hooks/use-update-attachment-folder";
import type { AttachmentFolder } from "../../../types/attachment-folder.types";
import { canParentFolder, folderPath } from "../../../utils/folder-path";
import { UNFILED_FOLDER } from "../../../constants/media-types";

/**
 * Điều phối nháp thư mục và khóa các lần lưu/xóa trùng trong thư viện tệp.
 *
 * @param canRead - Quyền đọc cây thư mục; chỉ tải khi popup mở.
 * @returns Form tên/cha, cây thư mục và trạng thái thao tác đang chạy.
 */
export function useAttachmentFolderManager(canRead: boolean) {
  const t = useTranslations("system.attachment");
  const currentUser = useCurrentUser();
  const errorMessage = useApiErrorMessage();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AttachmentFolder | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AttachmentFolder | null>(null);
  const [deleteFiles, setDeleteFiles] = useState(false);
  const schema = useMemo(
    () =>
      z.object({
        name: z.string().trim().min(1, t("folderNameRequired")).max(150, t("folderNameMax")),
        parentId: z.string(),
      }),
    [t],
  );
  const form = useForm<{ name: string; parentId: string }>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", parentId: UNFILED_FOLDER },
  });
  const query = useAttachmentFolders(canRead && open);
  const createFolder = useCreateAttachmentFolder();
  const updateFolder = useUpdateAttachmentFolder();
  const removeFolder = useDeleteAttachmentFolder();
  const runAction = useActionLock();
  /** Xóa nháp sau khi lưu/xóa thành công hoặc khi người dùng hủy sửa. */
  const cancelEdit = () => {
    setEditing(null);
    form.reset({ name: "", parentId: UNFILED_FOLDER });
  };
  /**
   * Lưu tên và cha, giữ nháp cùng thông báo khi API từ chối.
   *
   * @param values - Dữ liệu đã được schema kiểm tra.
   * @returns Promise xử lý request và cập nhật form.
   */
  const submitValues = async ({ name, parentId }: { name: string; parentId: string }) => {
    const data = { name, parentId: parentId === UNFILED_FOLDER ? null : parentId };
    try {
      if (editing) await updateFolder.mutateAsync({ id: editing.id, ...data });
      else await createFolder.mutateAsync(data);
      cancelEdit();
    } catch (error) {
      const message = isApiError(error) ? error.fieldErrors().name : undefined;
      form.setError(message ? "name" : "root", { message: message ?? errorMessage(error) });
    }
  };
  /**
   * Khóa trước validate bất đồng bộ và chặn submit lan tới form cha.
   *
   * @param event - Sự kiện submit nếu gọi từ form.
   * @returns Promise kết thúc validate/request; bỏ qua lượt trùng đang chạy.
   */
  const save = (event?: FormEvent) => {
    event?.preventDefault();
    event?.stopPropagation();
    return runAction(() => form.handleSubmit(submitValues)());
  };
  /**
   * Xóa một thư mục, giữ hộp xác nhận để thử lại nếu API từ chối.
   *
   * @returns Promise hoàn tất; mutation chung đã hiển thị lỗi API.
   */
  const confirmDelete = () =>
    runAction(async () => {
      if (!pendingDelete) return;
      try {
        await removeFolder.mutateAsync({ id: pendingDelete.id, deleteFiles });
        cancelEdit();
        setPendingDelete(null);
      } catch {
        // useResourceMutation đã hiển thị lỗi; giữ nguyên lựa chọn để người dùng thử lại.
      }
    });
  const folders = query.data ?? [];
  const parentOptions = folders
    .filter(
      (folder) =>
        folder.createdById === (editing?.createdById ?? currentUser.data?.user.id) &&
        (!editing || canParentFolder(folder, editing.id, folders)),
    )
    .map((folder) => ({ value: folder.id, label: folderPath(folder, folders) }));
  return {
    open,
    setOpen,
    editing,
    pendingDelete,
    /**
     * Chọn thư mục và đặt lại chế độ giữ tệp.
     *
     * @param folder - Thư mục cần xác nhận hoặc null khi đóng.
     */
    setPendingDelete: (folder: AttachmentFolder | null) => {
      setDeleteFiles(false);
      setPendingDelete(folder);
    },
    deleteFiles,
    setDeleteFiles,
    parentOptions,
    form,
    save,
    query,
    cancelEdit,
    busy:
      form.formState.isSubmitting ||
      createFolder.isPending ||
      updateFolder.isPending ||
      removeFolder.isPending,
    /**
     * Mở nháp tên/cha.
     *
     * @param folder - Thư mục được phép sửa từ dòng bảng.
     */
    edit: (folder: AttachmentFolder) => {
      setEditing(folder);
      form.reset({ name: folder.name, parentId: folder.parentId ?? UNFILED_FOLDER });
    },
    confirmDelete,
  };
}
