// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import rootMessages from "@/messages/en.json";
import { useProfileDialog } from "@/modules/system/components/current-user/hooks/use-profile-dialog";
import { OAUTH_MODE, OAUTH_STORAGE_KEYS } from "@/modules/system/constants/auth-storage";
import { authKeys } from "@/modules/system/constants/query-keys";
import systemMessages from "@/modules/system/messages/en.json";
import { authService } from "@/modules/system/services/auth.service";
import type { AuthUser } from "@/modules/system/types/auth.types";
import { ApiError } from "@/shares/lib/api/api-error";
import { createCancelledError } from "@/shares/lib/api/safe-fetch";

const mocks = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() },
  update: vi.fn().mockResolvedValue({}),
}));
vi.mock("sonner", () => ({ toast: mocks.toast }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
vi.mock("@/modules/system/hooks/use-update-profile", () => ({
  useUpdateProfile: () => ({ mutateAsync: mocks.update, isPending: false }),
}));

const user: AuthUser = {
  id: "mine",
  email: "qa@example.test",
  username: "qa_user",
  fullName: "QA User",
  avatar: null,
  isActive: true,
  isStaff: false,
  isSuperuser: false,
  isNovel: false,
  isVerified: false,
  emailVerifiedAt: null,
  lastLogin: null,
  lastSeenAt: null,
  dateJoined: "2026-12-02T00:00:00Z",
};

/**
 * Dựng hook với API giả và i18n thật, giữ cache riêng để kiểm invalidate.
 * @param options - Chế độ URL và trạng thái mở cần kiểm.
 * @returns Hook hồ sơ cùng QueryClient của ca kiểm thử.
 */
function setup(
  options: { open?: boolean; urlMode?: "page" | "dialog"; canNotifications?: boolean } = {},
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  client.setQueryData(authKeys.me(), { user, roles: [], permissions: [] });
  client.setQueryData(["unrelated"], { keep: true });
  /** Cấp cache và bản dịch. @param props - Nội dung cần bọc. @returns Provider riêng của ca kiểm. */
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>
        <NextIntlClientProvider locale="en" messages={{ ...rootMessages, system: systemMessages }}>
          {children}
        </NextIntlClientProvider>
      </QueryClientProvider>
    );
  }
  return {
    client,
    ...renderHook(
      () =>
        useProfileDialog({
          user,
          open: options.open ?? true,
          urlMode: options.urlMode,
          canNotifications: options.canNotifications,
        }),
      { wrapper: Wrapper },
    ),
  };
}

beforeEach(() => {
  vi.spyOn(authService, "listSocialAccounts").mockResolvedValue([]);
  vi.spyOn(authService, "unlinkSocialAccount").mockResolvedValue();
  vi.spyOn(authService, "sendVerificationEmail").mockResolvedValue({ detail: "ok" });
  vi.spyOn(authService, "getSocialAuthUrl").mockResolvedValue({
    authorizationUrl: "javascript:alert(1)",
  });
  window.history.replaceState(null, "", "/portal/profile");
  sessionStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("Luồng tài khoản trong hồ sơ", () => {
  it("link tới tab thông báo bị ẩn quay về thông tin, không để màn trống", () => {
    window.history.replaceState(null, "", "/portal/profile?tab=notifications");
    const { result } = setup({ urlMode: "page", canNotifications: false });
    expect(result.current.activeTab).toBe("info");
  });
  it("trang ưu tiên tab chuẩn, giữ query khác và bỏ alias profileTab khi chuyển", () => {
    window.history.replaceState(null, "", "/portal/profile?tab=security&profileTab=social&keep=1");
    const { result } = setup({ urlMode: "page" });
    expect(result.current.activeTab).toBe("security");
    act(() => result.current.setActiveTab("notifications"));
    expect(new URLSearchParams(location.search).get("tab")).toBe("notifications");
    expect(new URLSearchParams(location.search).has("profileTab")).toBe(false);
    expect(new URLSearchParams(location.search).get("keep")).toBe("1");
  });
  it("đọc link profileTab cũ nhưng dialog giữ nguyên tab của trang cha", () => {
    window.history.replaceState(null, "", "/admin?tab=settings&profile=open&profileTab=password");
    const { result } = setup();
    expect(result.current.activeTab).toBe("security");
    act(() => result.current.setActiveTab("social"));
    expect(new URLSearchParams(location.search).get("tab")).toBe("settings");
    expect(new URLSearchParams(location.search).get("profileTab")).toBe("social");
  });
  it("dialog đóng không tải, query mở truyền AbortSignal xuống service", async () => {
    const closed = setup({ open: false });
    expect(authService.listSocialAccounts).not.toHaveBeenCalled();
    closed.unmount();
    setup();
    await waitFor(() => expect(authService.listSocialAccounts).toHaveBeenCalledOnce());
    expect(vi.mocked(authService.listSocialAccounts).mock.calls[0][0]).toBeInstanceOf(AbortSignal);
  });
  it("gỡ liên kết sau xác nhận, chỉ invalidate hai khóa liên quan và toast một lần", async () => {
    const { client, result } = setup();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    act(() => result.current.handleRequestUnlink("google"));
    await act(async () => result.current.handleConfirmUnlink());
    expect(authService.unlinkSocialAccount).toHaveBeenCalledExactlyOnceWith("google");
    expect(invalidate.mock.calls.map((call) => call[0]?.queryKey)).toEqual([
      authKeys.socialAccounts(),
      authKeys.me(),
    ]);
    expect(client.getQueryData(["unrelated"])).toEqual({ keep: true });
    expect(mocks.toast.success).toHaveBeenCalledExactlyOnceWith(
      systemMessages.auth.profile.socialUnlinkSuccess,
    );
    expect(result.current.unlinkProvider).toBeNull();
  });
  it("gỡ bị từ chối báo một lỗi đã dịch, không invalidate hoặc rò rejection", async () => {
    vi.mocked(authService.unlinkSocialAccount).mockRejectedValue(
      new ApiError({ status: 403, code: "PERMISSION_DENIED", message: "Bị từ chối" }),
    );
    const { client, result } = setup();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    act(() => result.current.handleRequestUnlink("google"));
    await act(async () => result.current.handleConfirmUnlink());
    expect(mocks.toast.error).toHaveBeenCalledOnce();
    expect(mocks.toast.error.mock.calls[0][0]).not.toBe("Bị từ chối");
    expect(invalidate).not.toHaveBeenCalled();
    expect(result.current.unlinkProvider).toBeNull();
  });
  it("gửi xác minh thành công bắt đầu cooldown, chặn gửi lại và đếm giảm", async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.isLoadingSocials).toBe(false));
    vi.useFakeTimers();
    await act(async () => result.current.handleSendVerificationEmail());
    expect(result.current.verificationCooldown).toBe(60);
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.verificationCooldown).toBe(59);
    await act(async () => result.current.handleSendVerificationEmail());
    expect(authService.sendVerificationEmail).toHaveBeenCalledOnce();
    expect(mocks.toast.success).toHaveBeenCalledExactlyOnceWith(
      systemMessages.auth.profile.verificationSentSuccess,
    );
  });
  it("gửi xác minh lỗi không khóa cooldown, thử lại thành công được", async () => {
    vi.mocked(authService.sendVerificationEmail).mockRejectedValueOnce(
      new ApiError({ status: 503, code: "SERVER_ERROR", message: "Lỗi máy chủ" }),
    );
    const { result } = setup();
    await act(async () => result.current.handleSendVerificationEmail());
    expect(result.current.verificationCooldown).toBe(0);
    expect(mocks.toast.error).toHaveBeenCalledOnce();
    await act(async () => result.current.handleSendVerificationEmail());
    await waitFor(() => expect(result.current.verificationCooldown).toBe(60));
    expect(authService.sendVerificationEmail).toHaveBeenCalledTimes(2);
  });
  it("OAuth giữ nonce/mode/callback và không chuyển tới URL javascript", async () => {
    const { result } = setup();
    const href = location.href;
    await act(async () => result.current.handleLink("google"));
    expect(sessionStorage.getItem(OAUTH_STORAGE_KEYS.mode)).toBe(OAUTH_MODE.link);
    expect(authService.getSocialAuthUrl).toHaveBeenCalledExactlyOnceWith(
      "google",
      sessionStorage.getItem(OAUTH_STORAGE_KEYS.state),
      `${location.origin}/auth/callback/google`,
    );
    expect(location.href).toBe(href);
    expect(result.current.connectingProvider).toBeNull();
  });
  it("OAuth API lỗi chỉ báo một lần, cho phép bắt đầu lại", async () => {
    vi.mocked(authService.getSocialAuthUrl).mockRejectedValue(
      new ApiError({ status: 503, code: "SERVER_ERROR", message: "Unavailable" }),
    );
    const { result } = setup();
    await act(async () => result.current.handleLink("github"));
    expect(mocks.toast.error).toHaveBeenCalledOnce();
    expect(result.current.connectingProvider).toBeNull();
  });
  it("kết quả profile đã hủy không gắn lỗi lên form hiện tại", async () => {
    mocks.update.mockRejectedValueOnce(createCancelledError());
    const { result } = setup();
    await act(async () => result.current.handleRemoveAvatar());
    expect(result.current.infoForm.formState.errors.root).toBeUndefined();
  });
});
