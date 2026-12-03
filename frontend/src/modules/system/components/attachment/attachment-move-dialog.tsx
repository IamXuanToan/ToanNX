"use client";

import { useTranslations } from "next-intl";

import { SelectField } from "@/shares/components/common/select-field";
import { ErrorState } from "@/shares/components/errors/error-state";
import { Button } from "@/shares/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shares/components/ui/dialog";

import { UNFILED_FOLDER } from "../../constants/media-types";
import { folderPath } from "../../utils/folder-path";
import type { Attachment } from "../../types/attachment.types";
import { useAttachmentMoveDialog } from "./hooks/use-attachment-move-dialog";

/**
 * Chọn đích và xác nhận chuyển nhóm tệp cùng chủ sở hữu.
 *
 * @param props - Tệp cần chuyển, quyền đọc cây và callback đóng/hoàn tất.
 * @param props.files - Các file người dùng vừa chọn để upload.
 * @param props.canReadFolders - Cờ quyền `canReadFolders` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.onClose - Callback đóng giao diện hiện tại.
 * @param props.onDone - Callback cho tương tác `onDone`, do component cha cung cấp.
 * @returns Dialog chọn nhóm hoặc chưa phân loại, khóa khi đang gửi.
 */
export function AttachmentMoveDialog({
  files,
  canReadFolders,
  onClose,
  onDone,
}: {
  files: Attachment[];
  canReadFolders: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const t = useTranslations("system.attachment");
  const state = useAttachmentMoveDialog(files, canReadFolders, onDone);
  return (
    <Dialog open onOpenChange={(open) => !open && !state.busy && onClose()}>
      <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("moveFiles")}</DialogTitle>
          <DialogDescription>{t("moveDescription")}</DialogDescription>
        </DialogHeader>
        {canReadFolders && state.query.isError ? (
          <ErrorState onRetry={() => state.query.refetch()} />
        ) : (
          <SelectField
            aria-label={t("destinationFolder")}
            searchable
            value={state.folderId}
            onValueChange={state.setFolderId}
            disabled={state.busy || (canReadFolders && state.query.isPending)}
            options={[
              { value: UNFILED_FOLDER, label: t("unfiled") },
              ...state.folders.map((folder) => ({
                value: folder.id,
                label: folderPath(folder, state.folders),
              })),
            ]}
          />
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={state.busy} onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            type="button"
            disabled={
              state.busy ||
              !state.canMove ||
              (canReadFolders && (state.query.isPending || state.query.isError))
            }
            onClick={state.move}
          >
            {t("moveFiles")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
