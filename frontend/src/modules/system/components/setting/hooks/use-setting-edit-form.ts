"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import type { UploadedFile } from "@/shares/components/common/image-upload.types";

import { SETTING_KEY } from "../../../constants/setting-key";
import { usePublicSettings } from "../../../hooks/use-public-settings";
import { useUpdateSetting } from "../../../hooks/use-update-setting";
import type { SystemSetting } from "../../../types/setting.types";

/** Ghi giá trị cấu hình và chọn ảnh công khai cho nút góp ý. */
export function useSettingEditForm(setting: SystemSetting, onSuccess: () => void) {
  const t = useTranslations("system.settings.table");
  const updateSetting = useUpdateSetting(setting.id);
  const publicSettings = usePublicSettings();
  const [valueText, setValueText] = useState(() => JSON.stringify(setting.value, null, 2));
  const [errorText, setErrorText] = useState<string | null>(null);
  const [selectedAvatar, setSelectedAvatar] = useState<UploadedFile | null | undefined>(undefined);
  const config = setting.value as { avatarId?: string | null; avatar_id?: string | null } | null;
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
  const handleAvatarChange = (file: UploadedFile | null) => {
    setSelectedAvatar(file);
    setValueText(JSON.stringify({ avatar_id: file?.id ?? null }));
    setErrorText(null);
  };
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    let value: unknown;
    try {
      value = JSON.parse(valueText);
    } catch {
      setErrorText(t("jsonInvalid"));
      return;
    }
    try {
      await updateSetting.mutateAsync({ value });
      toast.success(t("saveValue"));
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
    handleAvatarChange,
    handleSubmit,
    isPending: updateSetting.isPending,
    isFeedbackConfig: setting.key === SETTING_KEY.publicFeedbackConfig,
  };
}
