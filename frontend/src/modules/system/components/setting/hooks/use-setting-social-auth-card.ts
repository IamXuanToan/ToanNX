"use client";
import { useState } from "react";
import { useSettings } from "../../../hooks/use-settings";
import { useUpdateSetting } from "../../../hooks/use-update-setting";

/** State bật/tắt đăng nhập mạng xã hội, chỉ mutation chung phát thông báo. */
export function useSettingSocialAuthCard() {
  const { data: settingsData, isPending } = useSettings({ category: "auth", page_size: 20 });

  const googleSetting = settingsData?.items.find((s) => s.key === "auth_google_enabled");
  const githubSetting = settingsData?.items.find((s) => s.key === "auth_github_enabled");

  const updateGoogle = useUpdateSetting(googleSetting?.id ?? "");
  const updateGithub = useUpdateSetting(githubSetting?.id ?? "");

  const [toggling, setToggling] = useState<string | null>(null);

  const handleToggle = async (
    settingKey: "auth_google_enabled" | "auth_github_enabled",
    checked: boolean,
  ) => {
    const setting = settingKey === "auth_google_enabled" ? googleSetting : githubSetting;
    const updater = settingKey === "auth_google_enabled" ? updateGoogle : updateGithub;
    if (!setting) return;

    setToggling(settingKey);
    try {
      await updater.mutateAsync({ value: checked });
    } catch {
      /* Mutation đã hiển thị lỗi; giữ trạng thái máy chủ. */
    } finally {
      setToggling(null);
    }
  };

  const isGoogleChecked = Boolean(googleSetting?.value ?? true);
  const isGithubChecked = Boolean(githubSetting?.value ?? true);

  return { isPending, toggling, handleToggle, isGoogleChecked, isGithubChecked };
}
