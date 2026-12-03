"use client";

import type { ComponentProps } from "react";
import { useTranslations } from "next-intl";

import { ImageUpload } from "@/shares/components/common/image-upload";
import type { FolderCapabilities } from "../../types/attachment-folder.types";

import { useAttachmentImageUpload } from "./hooks/use-attachment-image-upload";
import { AttachmentPicker } from "./attachment-picker";

/**
 * Ô ảnh của form: chỉ chọn ảnh đã có trong Thư viện (avatar, logo…).
 *
 * @param props - Props của `ImageUpload` và quyền truy cập Thư viện.
 * @param props.canRead - Cờ quyền `canRead` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canUpload - Cờ quyền `canUpload` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.folders - Quyền và thao tác được phép trên thư mục file.
 * @param props.hideHint - Ẩn dòng chữ gợi ý bên dưới nếu đã có tooltip hoặc không cần hiển thị lộ thiên.
 * @returns Ô chọn ảnh từ Thư viện.
 */
export function AttachmentImageUpload({
  canRead,
  canUpload,
  folders,
  hideHint,
  ...props
}: Omit<ComponentProps<typeof ImageUpload>, "onChoose" | "chooseLabel"> & {
  canRead: boolean;
  canUpload: boolean;
  folders?: FolderCapabilities;
  hideHint?: boolean;
}) {
  const t = useTranslations("system.attachment");
  const upload = useAttachmentImageUpload(props.onChange);
  return (
    <>
      <ImageUpload
        {...props}
        hideHint={hideHint}
        onChoose={canRead ? upload.openLibrary : undefined}
        chooseLabel={t("chooseImage")}
      />
      {upload.libraryOpen ? (
        <AttachmentPicker
          canUpload={canUpload}
          folders={folders}
          canDelete={folders?.canDeleteFiles}
          onSelect={upload.select}
          onClose={upload.closeLibrary}
        />
      ) : null}
    </>
  );
}
