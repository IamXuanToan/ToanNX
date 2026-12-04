"use client";

import { AttachmentPicker } from "@/modules/system/components/attachment/attachment-picker";
import { ATTACHMENT_PERMISSIONS } from "@/modules/system/permissions/attachment-permission";
import { usePermission } from "@/modules/system/hooks/use-permission";

/**
 * Hiển thị phần giao diện khung ứng dụng và kết nối các tương tác của component.
 *
 * @param props - Cấu hình hiển thị, dữ liệu và callback do component cha truyền vào.
 * @param props.onSelect - Callback nhận phần tử người dùng chọn.
 * @param props.onClose - Callback đóng giao diện hiện tại.
 * @returns Cây React hiển thị khung ứng dụng theo dữ liệu và trạng thái hiện tại.
 */
export function AdminAttachmentPickerSlot(props: {
  onSelect: (file: { id: string; url: string }) => void;
  onClose: () => void;
}) {
  const canUpload = usePermission(ATTACHMENT_PERMISSIONS.create);
  return <AttachmentPicker canUpload={canUpload} {...props} />;
}
