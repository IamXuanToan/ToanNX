// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { authKeys, notificationKeys } from "@/modules/system/constants/query-keys";
import { useRegisterPushDevice } from "@/modules/system/hooks/use-register-push-device";
import { pushDeviceService } from "@/modules/system/services/push-device.service";
import type { PushDevice } from "@/modules/system/types/notification.types";
import { CLIENT_ERROR_CODES } from "@/shares/constants/client-error-codes";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
const device: PushDevice = {
  id: "qa-device",
  label: "QA",
  isActive: true,
  lastSeenAt: null,
  createdAt: "2026-12-02T00:00:00Z",
};

/**
 * Dựng mutation với danh tính và cache riêng để mô phỏng hai lần mount khi đổi phiên.
 * @param ownerId - Chủ danh tính ban đầu của cache.
 * @returns Mutation và cache của ca kiểm thử.
 */
function setup(ownerId: string) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  client.setQueryData(authKeys.me(), { user: { id: ownerId } });
  /** Cấp cache. @param props - Hook con cần bọc. @returns Provider riêng của lần mount. */
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  return { client, ...renderHook(useRegisterPushDevice, { wrapper: Wrapper }) };
}
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Đăng ký push đúng chủ phiên", () => {
  it("chuông và thẻ cài đặt cùng đăng ký chỉ gửi một API và một invalidate", async () => {
    let resolve!: (value: PushDevice) => void;
    const spy = vi.spyOn(pushDeviceService, "register").mockReturnValue(
      new Promise<PushDevice>((done) => {
        resolve = done;
      }),
    );
    const first = setup("user-a");
    const second = setup("user-a");
    const invalidateA = vi.spyOn(first.client, "invalidateQueries");
    const invalidateB = vi.spyOn(second.client, "invalidateQueries");
    let pendingA!: Promise<unknown>, pendingB!: Promise<unknown>;
    act(() => {
      pendingA = first.result.current.mutateAsync({
        ownerId: "user-a",
        fcmToken: "same-token",
        deviceLabel: "QA",
      });
      pendingB = second.result.current.mutateAsync({
        ownerId: "user-a",
        fcmToken: "same-token",
        deviceLabel: "QA",
      });
    });
    await waitFor(() => expect(spy).toHaveBeenCalledOnce());
    await act(async () => {
      resolve(device);
      await pendingA;
      await pendingB;
    });
    expect(spy).toHaveBeenCalledOnce();
    expect(invalidateA.mock.calls.length + invalidateB.mock.calls.length).toBe(1);
  });
  it("công việc đang chờ của tài khoản cũ không gửi API", async () => {
    const spy = vi.spyOn(pushDeviceService, "register").mockResolvedValue(device);
    const view = setup("user-b");
    await act(async () => {
      await expect(
        view.result.current.mutateAsync({
          ownerId: "user-a",
          fcmToken: "fake-token",
          deviceLabel: "QA",
        }),
      ).rejects.toMatchObject({ code: CLIENT_ERROR_CODES.cancelled });
    });
    expect(spy).not.toHaveBeenCalled();
  });
  it("hai lần mount khác phiên gửi tuần tự, A trả muộn bị bỏ trước khi B đăng ký", async () => {
    let resolveA!: (value: PushDevice) => void;
    const spy = vi
      .spyOn(pushDeviceService, "register")
      .mockReturnValueOnce(
        new Promise<PushDevice>((resolve) => {
          resolveA = resolve;
        }),
      )
      .mockResolvedValue(device);
    const first = setup("user-a");
    let pendingA!: Promise<unknown>, pendingB!: Promise<unknown>;
    act(() => {
      pendingA = first.result.current
        .mutateAsync({ ownerId: "user-a", fcmToken: "token-a", deviceLabel: "A" })
        .catch((error: unknown) => error);
    });
    await waitFor(() => expect(spy).toHaveBeenCalledTimes(1));
    act(() => first.client.clear());
    const second = setup("user-b");
    act(() => {
      pendingB = second.result.current.mutateAsync({
        ownerId: "user-b",
        fcmToken: "token-b",
        deviceLabel: "B",
      });
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(spy).toHaveBeenCalledTimes(1);
    await act(async () => {
      resolveA(device);
      await pendingA;
      await pendingB;
    });
    expect(await pendingA).toMatchObject({ code: CLIENT_ERROR_CODES.cancelled });
    expect(spy.mock.calls).toEqual([
      ["token-a", "A"],
      ["token-b", "B"],
    ]);
    expect(second.client.getQueryData(authKeys.me())).toEqual({ user: { id: "user-b" } });
  });
  it("API lỗi không làm kẹt hàng đợi và thành công chỉ invalidate danh sách thiết bị", async () => {
    const failure = new Error("offline");
    const spy = vi
      .spyOn(pushDeviceService, "register")
      .mockRejectedValueOnce(failure)
      .mockResolvedValue(device);
    const view = setup("user-a");
    const invalidate = vi.spyOn(view.client, "invalidateQueries");
    await act(async () => {
      await expect(
        view.result.current.mutateAsync({
          ownerId: "user-a",
          fcmToken: "fake-token",
          deviceLabel: "QA",
        }),
      ).rejects.toBe(failure);
      await view.result.current.mutateAsync({
        ownerId: "user-a",
        fcmToken: "fake-token",
        deviceLabel: "QA",
      });
    });
    expect(spy).toHaveBeenCalledTimes(2);
    expect(invalidate).toHaveBeenCalledExactlyOnceWith({ queryKey: notificationKeys.devices() });
  });
});
