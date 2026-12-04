// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { FormEvent } from "react";
import { useSettingEditForm } from "@/modules/system/components/setting/hooks/use-setting-edit-form";
import type { SystemSetting } from "@/modules/system/types/setting.types";
import { SETTING_KEY } from "@/modules/system/constants/setting-key";

const mock = vi.hoisted(() => ({ save: vi.fn().mockResolvedValue({}) }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/modules/system/hooks/use-update-setting", () => ({
  useUpdateSetting: () => ({ mutateAsync: mock.save, isPending: false }),
}));
vi.mock("@/modules/system/hooks/use-public-settings", () => ({
  usePublicSettings: () => ({
    data: { settings: { public_feedback_avatar_url: "https://example.test/avatar.png" } },
  }),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("đổi cỡ nút giữ ảnh cũ và đổi ảnh giữ cỡ đã chọn", async () => {
  const setting = {
    id: "config-1",
    key: SETTING_KEY.publicFeedbackConfig,
    value: { avatar_id: "image-1", launcher_size: "md" },
  } as unknown as SystemSetting;
  const { result } = renderHook(() => useSettingEditForm(setting, vi.fn()));
  act(() => result.current.handleLauncherSizeChange("lg"));
  await act(() => result.current.handleSubmit({ preventDefault: vi.fn() } as unknown as FormEvent));
  expect(mock.save).toHaveBeenLastCalledWith({
    value: { avatar_id: "image-1", launcher_size: "lg" },
  });
  act(() =>
    result.current.handleAvatarChange({
      id: "image-2",
      url: "https://example.test/new.png",
      name: "New",
    }),
  );
  await act(() => result.current.handleSubmit({ preventDefault: vi.fn() } as unknown as FormEvent));
  expect(mock.save).toHaveBeenLastCalledWith({
    value: { avatar_id: "image-2", launcher_size: "lg" },
  });
});

it("bỏ ảnh không làm mất kích thước và không gửi URL ảnh lên cấu hình", async () => {
  const setting = {
    id: "config-1",
    key: SETTING_KEY.publicFeedbackConfig,
    value: { avatarId: "image-1", launcherSize: "sm" },
  } as unknown as SystemSetting;
  const { result } = renderHook(() => useSettingEditForm(setting, vi.fn()));
  act(() => result.current.handleAvatarChange(null));
  await act(() => result.current.handleSubmit({ preventDefault: vi.fn() } as unknown as FormEvent));
  expect(mock.save).toHaveBeenLastCalledWith({ value: { avatar_id: null, launcher_size: "sm" } });
});
