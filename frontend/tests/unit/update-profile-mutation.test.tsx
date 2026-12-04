// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import rootMessages from "@/messages/en.json";
import systemMessages from "@/modules/system/messages/en.json";
import { authKeys } from "@/modules/system/constants/query-keys";
import { useUpdateProfile } from "@/modules/system/hooks/use-update-profile";
import { currentUserService } from "@/modules/system/services/current-user.service";
import type { CurrentUser } from "@/modules/system/types/auth.types";
import { ApiError } from "@/shares/lib/api/api-error";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const profile: CurrentUser = {
  user: {
    id: "mine",
    email: "qa@example.test",
    username: "qa",
    fullName: "Tên mới",
    avatar: null,
    isActive: true,
    isStaff: false,
    isSuperuser: false,
    isNovel: false,
    isVerified: true,
    emailVerifiedAt: null,
    lastLogin: null,
    lastSeenAt: null,
    dateJoined: "2026-12-02T00:00:00Z",
  },
  roles: [],
  permissions: [],
};

/** Dựng cache và i18n tiếng Anh thật. @returns Hook mutation cùng cache riêng để kiểm tác động. */
function setup() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  client.setQueryData(["unrelated"], { keep: true });
  client.setQueryData(authKeys.me(), profile);
  /** Cấp provider. @param props - Hook con. @returns Context của riêng ca kiểm thử. */
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>
        <NextIntlClientProvider locale="en" messages={{ ...rootMessages, system: systemMessages }}>
          {children}
        </NextIntlClientProvider>
      </QueryClientProvider>
    );
  }
  return { client, ...renderHook(useUpdateProfile, { wrapper: Wrapper }) };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("Cập nhật hồ sơ", () => {
  it("phản hồi của tài khoản cũ không ghi đè cache sau khi đăng xuất/đổi tài khoản", async () => {
    let resolve!: (value: CurrentUser) => void;
    vi.spyOn(currentUserService, "update").mockReturnValue(
      new Promise<CurrentUser>((done) => {
        resolve = done;
      }),
    );
    const { client, result } = setup();
    let pending!: Promise<unknown>;
    act(() => {
      pending = result.current
        .mutateAsync({ fullName: "Đổi tên" })
        .catch((error: unknown) => error);
    });
    const nextUser: CurrentUser = {
      ...profile,
      user: { ...profile.user, id: "other", username: "other", fullName: "Người mới" },
    };
    act(() => {
      client.clear();
      client.setQueryData(authKeys.me(), nextUser);
    });
    await act(async () => {
      resolve(profile);
      await pending;
    });
    expect(client.getQueryData(authKeys.me())).toEqual(nextUser);
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });
  it("toast dùng bản dịch mã lỗi thay vì thông báo tiếng Việt từ backend", async () => {
    const error = new ApiError({
      status: 409,
      code: "ACCOUNT_USERNAME_EXISTS",
      message: "Tên người dùng đã tồn tại.",
    });
    vi.spyOn(currentUserService, "update").mockRejectedValue(error);
    const { result } = setup();
    await act(async () => {
      await expect(result.current.mutateAsync({ username: "taken" })).rejects.toBe(error);
    });
    expect(toast.error).toHaveBeenCalledWith(rootMessages.errors.codes.ACCOUNT_USERNAME_EXISTS);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("thành công cập nhật hồ sơ và giữ cache không liên quan", async () => {
    vi.spyOn(currentUserService, "update").mockResolvedValue(profile);
    const { client, result } = setup();
    await act(async () => {
      await result.current.mutateAsync({ fullName: profile.user.fullName });
    });
    expect(client.getQueryData(authKeys.me())).toEqual(profile);
    expect(client.getQueryData(["unrelated"])).toEqual({ keep: true });
    expect(toast.success).toHaveBeenCalledExactlyOnceWith(
      systemMessages.auth.profile.successMessage,
    );
  });
});
