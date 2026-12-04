"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";

import type { UploadedFile } from "@/shares/components/common/image-upload.types";
import { resolveFloatingLauncherSize } from "@/shares/constants/floating-widget";

import { SETTING_KEY } from "../../../constants/setting-key";
import { usePublicSettings } from "../../../hooks/use-public-settings";
import { useUpdateSetting } from "../../../hooks/use-update-setting";
import type { SystemSetting } from "../../../types/setting.types";

/**
 * Ghi giá trị cấu hình và chọn ảnh công khai cho nút góp ý.
 *
 * @param setting - Bản ghi cấu hình đang được xử lý.
 * @param onSuccess - Callback sau khi thao tác hoàn tất thành công.
 * @returns Trạng thái và các thao tác cấu hình hệ thống, gồm `valueText`, `setValueText`, `errorText`,
 * `setErrorText`, ảnh/cỡ nút cùng handler thay đổi, gửi form và trạng thái mutation.
 */
export function useSettingEditForm(setting: SystemSetting, onSuccess: () => void) {
  const t = useTranslations("system.settings.table");
  const updateSetting = useUpdateSetting(setting.id);
  const publicSettings = usePublicSettings();
  const [valueText, setValueText] = useState(() => JSON.stringify(setting.value, null, 2));
  const [errorText, setErrorText] = useState<string | null>(null);
  const [selectedAvatar, setSelectedAvatar] = useState<UploadedFile | null | undefined>(undefined);
  const config = setting.value as {
    avatarId?: string | null;
    avatar_id?: string | null;
    launcherSize?: unknown;
    launcher_size?: unknown;
  } | null;
  const [launcherSize, setLauncherSize] = useState(() =>
    resolveFloatingLauncherSize(config?.launcherSize ?? config?.launcher_size),
  );
  const avatarId = config?.avatarId ?? config?.avatar_id;
  const avatarUrl = publicSettings.data?.settings?.[SETTING_KEY.publicFeedbackAvatarUrl];
  const avatar =
    selectedAvatar !== undefined
      ? selectedAvatar
      : avatarId
        ? {
            id: avatarId,
            url: typeof avatarUrl === "string" ? avatarUrl : "",
            name: setting.description || setting.key,
          }
        : null;
  /**
   * Cập nhật ảnh đại diện đang chọn trong form hồ sơ.
   *
   * @param file - File người dùng chọn hoặc bản ghi file đang được xử lý.
   */
  const handleAvatarChange = (file: UploadedFile | null) => {
    setSelectedAvatar(file);
    setErrorText(null);
  };
  /**
   * Gửi biểu mẫu sau khi dữ liệu được kiểm tra hợp lệ.
   *
   * @param event - Sự kiện tương tác cần xử lý.
   */
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    let value: unknown;
    try {
      value =
        setting.key === SETTING_KEY.publicFeedbackConfig
          ? { avatar_id: avatar?.id ?? null, launcher_size: launcherSize }
          : JSON.parse(valueText);
    } catch {
      setErrorText(t("jsonInvalid"));
      return;
    }
    try {
      await updateSetting.mutateAsync({ value });

      onSuccess();
    } catch (error) {
      setErrorText(error instanceof Error ? error.message : String(error));
    }
  };
  return {
    valueText,
    setValueText,
    errorText,
    setErrorText,
    avatar,
    launcherSize,
    /**
     * Đổi cỡ nút trong danh sách cấu hình đã chuẩn hóa.
     *
     * @param value - Mã kích thước được chọn từ SelectField.
     */
    handleLauncherSizeChange: (value: string) =>
      setLauncherSize(resolveFloatingLauncherSize(value)),
    handleAvatarChange,
    handleSubmit,
    isPending: updateSetting.isPending,
    isFeedbackConfig: setting.key === SETTING_KEY.publicFeedbackConfig,
  };
}
