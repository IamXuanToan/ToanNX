"use client";

import { NotificationBell } from "@/modules/system/components/notification/notification-bell";
import { ATTACHMENT_PERMISSIONS } from "@/modules/system/permissions/attachment-permission";
import { UserMenu } from "@/modules/system/components/current-user/user-menu";
import { usePermission } from "@/modules/system/hooks/use-permission";
import { LanguageSwitcher } from "@/shares/components/layout/language-switcher";
import { ThemeSwitcher } from "@/shares/components/layout/theme-switcher";

import { AdminAttachmentPickerSlot } from "./admin-attachment-picker-slot";

/**
 * Nhóm nút bên phải header: ngôn ngữ, giao diện; tài khoản chỉ có ở đây khi không có sidebar.
 *
 * @param props - Có hiện menu tài khoản không.
 * @param props.withAccount - Cờ kèm phần tài khoản trong cấu trúc menu. Mặc định `false`.
 * @returns Nhóm nút.
 */
export function HeaderActions({ withAccount = false }: { withAccount?: boolean }) {
  const canReadLibrary = usePermission(ATTACHMENT_PERMISSIONS.read);
  return (
    <div className="flex items-center gap-2">
      <NotificationBell />
      <LanguageSwitcher />
      <ThemeSwitcher />
      {withAccount ? (
        <UserMenu
          renderAttachmentPicker={
            canReadLibrary
              ? (pickerProps) => <AdminAttachmentPickerSlot {...pickerProps} />
              : undefined
          }
        />
      ) : null}
    </div>
  );
}
