"use client";

import { useTranslations } from "next-intl";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shares/components/ui/dialog";

import type { SystemSetting } from "../../types/setting.types";
import { SettingEditForm } from "./setting-edit-form";

/**
 * Hợp đồng dữ liệu và callback cấu hình cho cấu hình hệ thống.
 */
interface SettingEditDialogProps {
  setting: SystemSetting | null;
  open: boolean;
  /** Mở từ nút Xem (hoặc thiếu quyền sửa): chỉ xem giá trị, không lưu. */
  readOnly: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Dialog chỉnh sửa giá trị cấu hình hệ thống.
 *
 * @param props - Cấu hình setting đang chọn và callback đóng/mở.
 * @param props.setting - Bản ghi cấu hình đang được xử lý.
 * @param props.open - Trạng thái mở hiện tại của hộp thoại hoặc menu.
 * @param props.readOnly - Mở từ nút Xem (hoặc thiếu quyền sửa): chỉ xem giá trị, không lưu.
 * @param props.onOpenChange - Callback cập nhật trạng thái mở của hộp thoại hoặc menu.
 * @returns Dialog chỉnh sửa giá trị cấu hình.
 */
export function SettingEditDialog({
  setting,
  open,
  readOnly,
  onOpenChange,
}: SettingEditDialogProps) {
  const t = useTranslations("system.settings.table");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("editValueTitle")}</DialogTitle>
          <DialogDescription>{t("editValueDesc", { key: setting?.key ?? "" })}</DialogDescription>
        </DialogHeader>

        {setting ? (
          <SettingEditForm
            key={setting.id}
            setting={setting}
            readOnly={readOnly}
            onCancel={() => onOpenChange(false)}
            onSuccess={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
