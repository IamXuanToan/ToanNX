"use client";

import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";

import { Button } from "@/shares/components/ui/button";
import { DialogFooter } from "@/shares/components/ui/dialog";
import { Label } from "@/shares/components/ui/label";
import { Textarea } from "@/shares/components/ui/textarea";
import { SelectField } from "@/shares/components/common/select-field";
import {
  FLOATING_LAUNCHER_SIZES,
  FLOATING_LAUNCHER_SIZE_OPTIONS,
} from "@/shares/constants/floating-widget";

import { AttachmentImageUploadView } from "../../views/attachment/attachment-image-upload-view";
import { useSettingEditForm } from "./hooks/use-setting-edit-form";
import type { SystemSetting } from "../../types/setting.types";

/**
 * Hợp đồng dữ liệu và callback cấu hình cho cấu hình hệ thống.
 */
interface SettingEditFormProps {
  setting: SystemSetting;
  /** Chỉ xem: ô giá trị khóa, không có nút Lưu, nút trái là Quay lại. */
  readOnly?: boolean;
  onCancel: () => void;
  onSuccess: () => void;
}

/**
 * Form chỉnh sửa giá trị JSON của cấu hình hệ thống.
 *
 * @param props - Cấu hình hệ thống và callback đóng/thành công.
 * @param props.setting - Bản ghi cấu hình đang được xử lý.
 * @param props.readOnly - Chỉ xem: ô giá trị khóa, không có nút Lưu, nút trái là Quay lại. Mặc định `false`.
 * @param props.onCancel - Callback: hủy thao tác hiện tại và khôi phục trạng thái giao diện liên quan.
 * @param props.onSuccess - Callback sau khi thao tác hoàn tất thành công.
 * @returns Form chỉnh sửa giá trị.
 */
export function SettingEditForm({
  setting,
  readOnly = false,
  onCancel,
  onSuccess,
}: SettingEditFormProps) {
  const t = useTranslations("system.settings.table");
  const tActions = useTranslations("common.actions");
  const {
    valueText,
    setValueText,
    errorText,
    setErrorText,
    avatar,
    launcherSize,
    handleLauncherSizeChange,
    handleAvatarChange,
    handleSubmit,
    isPending,
    isFeedbackConfig,
  } = useSettingEditForm(setting, onSuccess);

  return (
    <form onSubmit={(e) => void handleSubmit(e)}>
      <div className="space-y-4 py-4">
        {setting.description ? (
          <p className="text-muted-foreground text-xs leading-relaxed">{setting.description}</p>
        ) : null}

        <div className="space-y-2">
          {isFeedbackConfig ? null : <Label htmlFor="setting-json-value">{t("valueLabel")}</Label>}
          {isFeedbackConfig ? (
            <div className="space-y-5">
              <div className="space-y-2">
                <Label>{t("feedbackAvatarLabel")}</Label>
                <AttachmentImageUploadView
                  value={avatar}
                  onChange={handleAvatarChange}
                  disabled={readOnly}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="feedback-launcher-size">{t("feedbackSizeLabel")}</Label>
                <SelectField
                  id="feedback-launcher-size"
                  value={launcherSize}
                  onValueChange={handleLauncherSizeChange}
                  disabled={readOnly}
                  options={FLOATING_LAUNCHER_SIZE_OPTIONS.map((value) => ({
                    value,
                    label: `${t(`feedbackSizes.${value}`)} (${FLOATING_LAUNCHER_SIZES[value]}px)`,
                  }))}
                />
                <p className="text-muted-foreground text-xs">{t("feedbackSizeHint")}</p>
              </div>
            </div>
          ) : (
            <Textarea
              id="setting-json-value"
              value={valueText}
              onChange={(e) => {
                setValueText(e.target.value);
                setErrorText(null);
              }}
              rows={8}
              readOnly={readOnly}
              className="font-mono text-xs"
              placeholder='true / "value" / 100 / {"key": "val"}'
            />
          )}
          {errorText ? <p className="text-destructive text-xs font-medium">{errorText}</p> : null}
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
          {readOnly ? tActions("close") : tActions("cancel")}
        </Button>
        {readOnly ? null : (
          <Button type="submit" disabled={isPending}>
            {isPending ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
            {t("saveValue")}
          </Button>
        )}
      </DialogFooter>
    </form>
  );
}
