"use client";

import { useState } from "react";
import { useActionLock } from "@/shares/hooks/use-action-lock";

import { useAttachmentFolders } from "../../../hooks/use-attachment-folders";
import { useMoveAttachments } from "../../../hooks/use-move-attachments";
import type { Attachment } from "../../../types/attachment.types";
import { UNFILED_FOLDER } from "../../../constants/media-types";

/**
 * Điều phối chuyển lô tệp tới thư mục cùng chủ sở hữu.
 *
 * @param files - Các tệp cần chuyển.
 * @param canReadFolders - Quyền đọc cây hiện tại; false chỉ cho bỏ phân loại.
 * @param onDone - Callback sau khi request đã hoàn tất thành công.
 * @returns Lựa chọn thư mục, khả năng gửi và trạng thái mutation.
 */
export function useAttachmentMoveDialog(
  files: Attachment[],
  canReadFolders: boolean,
  onDone: () => void,
) {
  const [folderId, setFolderId] = useState<string>(UNFILED_FOLDER);
  const query = useAttachmentFolders(canReadFolders);
  const mutation = useMoveAttachments();
  const runAction = useActionLock();
  const owners = new Set(files.map((file) => file.createdById));
  // Tắt query không loại dữ liệu cache; vẫn phải kiểm quyền khi dựng lựa chọn.
  const folders = (canReadFolders ? (query.data ?? []) : []).filter(
    (folder) => owners.size === 1 && owners.has(folder.createdById),
  );
  const canMove =
    files.length > 0 &&
    (folderId === UNFILED_FOLDER || folders.some((folder) => folder.id === folderId));
  /**
   * Chuyển lô đúng một lần; giữ popup/lựa chọn khi API từ chối.
   *
   * @returns Promise kết thúc request hoặc lượt bỏ qua do đang bận/đích không hợp lệ.
   */
  const move = () =>
    runAction(async () => {
      if (!canMove) return;
      try {
        await mutation.mutateAsync({
          ids: files.map((file) => file.id),
          folderId: folderId === UNFILED_FOLDER ? null : folderId,
        });
        onDone();
      } catch {
        // Mutation chung đã hiển thị lỗi; người dùng còn có thể chọn lại đích hoặc thử lại.
      }
    });
  return {
    folderId,
    setFolderId,
    query,
    folders,
    canMove,
    busy: mutation.isPending,
    move,
  };
}
