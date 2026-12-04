"use client";

import type { ComponentProps } from "react";

import { usePermission } from "@/modules/system/hooks/use-permission";

import { AttachmentImageUpload } from "../../components/attachment/attachment-image-upload";
import { ATTACHMENT_FOLDER_PERMISSIONS } from "../../permissions/attachment-folder-permission";
import { ATTACHMENT_PERMISSIONS } from "../../permissions/attachment-permission";

/**
 * Ghép các phần giao diện và kiểm quyền trang file đính kèm.
 *
 * Thuộc tính `props["aria-label"]`: Nhãn trợ năng của phần tử khi nội dung trực quan chưa đủ mô tả.
 *
 * @param props - Ô ảnh của form sử dụng Attachment.
 * @param props.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.shape - Hình dạng hiển thị của ảnh hoặc khung chọn.
 * @param props.fallback - Nội dung khi chưa có ảnh (chữ viết tắt tên…); mặc định icon ảnh.
 * @param props.hint - Nội dung hướng dẫn bổ sung cho trường nhập.
 * @param props.hideHint - Ẩn dòng chữ gợi ý bên dưới nếu đã có tooltip hoặc không cần hiển thị lộ thiên.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @returns Adapter chọn ảnh theo quyền Thư viện.
 */
export function AttachmentImageUploadView(
  props: Omit<ComponentProps<typeof AttachmentImageUpload>, "canRead" | "canUpload" | "folders">,
) {
  const canRead = usePermission(ATTACHMENT_PERMISSIONS.read);
  const canUpload = usePermission(ATTACHMENT_PERMISSIONS.create);
  const canReadFolders = usePermission(ATTACHMENT_FOLDER_PERMISSIONS.folderRead);
  const canCreateFolders = usePermission(ATTACHMENT_FOLDER_PERMISSIONS.folderCreate);
  const canUpdateFolders = usePermission(ATTACHMENT_FOLDER_PERMISSIONS.folderUpdate);
  const canDeleteFolders = usePermission(ATTACHMENT_FOLDER_PERMISSIONS.folderDelete);
  const canDeleteFiles = usePermission(ATTACHMENT_PERMISSIONS.delete);
  return (
    <AttachmentImageUpload
      {...props}
      canRead={canRead}
      canUpload={canUpload && canRead}
      folders={{
        canRead: canReadFolders,
        canCreate: canCreateFolders,
        canUpdate: canUpdateFolders,
        canDelete: canDeleteFolders,
        canDeleteFiles,
      }}
    />
  );
}
