// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import { type ReactNode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { usePushRegistration } from "@/modules/system/components/push-device/hooks/use-push-registration";
import {
  PUSH_DEVICE_SYNC_STORAGE_KEY,
  PUSH_DEVICE_SYNC_TTL_MS,
} from "@/modules/system/constants/notification-polling";
import { authKeys } from "@/modules/system/constants/query-keys";

let currentOwnerId = "user-a";
let activeClient: QueryClient;
vi.mock("@/modules/system/hooks/use-current-user", () => ({
  useCurrentUser: () => ({ data: { user: { id: currentOwnerId } } }),
}));

const mockRegister = vi.fn();
const mockGetPushToken = vi.fn();

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock("@/shares/lib/firebase-messaging", () => ({
  isPushSupported: () => true,
  getPushToken: () => mockGetPushToken(),
}));

vi.mock("@/modules/system/services/push-device.service", () => ({
  pushDeviceService: {
    register: (...args: unknown[]) => mockRegister(...args),
  },
}));

describe("usePushRegistration chống gọi trùng POST /push-devices", () => {
  beforeEach(() => {
    currentOwnerId = "user-a";
    localStorage.clear();
    mockRegister.mockReset().mockResolvedValue({ id: "dev-1" });
    mockGetPushToken.mockReset().mockResolvedValue("fcm-token-1");
    Object.defineProperty(globalThis, "Notification", {
      value: {
        permission: "granted",
        requestPermission: vi.fn().mockResolvedValue("granted"),
      },
      configurable: true,
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  /** Cấp cache riêng có danh tính của phiên. @param props - Nội dung test. @returns Provider query. */
  function Wrapper({ children }: { children: ReactNode }) {
    const [qc] = useState(() => {
      const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      client.setQueryData(authKeys.me(), { user: { id: currentOwnerId } });
      return client;
    });
    activeClient = qc;
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  }

  it("chỉ đăng ký 1 lần khi mount lặp lại với cùng token trong TTL 24h và gọi lại khi đổi token/hết hạn", async () => {
    const first = renderHook(() => usePushRegistration(true), { wrapper: Wrapper });
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockRegister).toHaveBeenCalledTimes(1);

    // LocalStorage không lưu raw FCM token
    const stored = localStorage.getItem(PUSH_DEVICE_SYNC_STORAGE_KEY) ?? "";
    expect(stored).not.toContain("fcm-token-1");

    // Unmount và mount lại ngay (mô phỏng F5 / chuyển layout) -> không gọi POST thừa
    first.unmount();
    const second = renderHook(() => usePushRegistration(true), { wrapper: Wrapper });
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockRegister).toHaveBeenCalledTimes(1);

    // Đổi FCM token mới -> tự đăng ký lại ngay
    second.unmount();
    mockGetPushToken.mockResolvedValue("fcm-token-2");
    renderHook(() => usePushRegistration(true), { wrapper: Wrapper });
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockRegister).toHaveBeenCalledTimes(2);

    // Hết hạn TTL 24h -> tự đồng bộ lại ở lần mount kế tiếp
    const parsed = JSON.parse(localStorage.getItem(PUSH_DEVICE_SYNC_STORAGE_KEY) ?? "{}");
    parsed.syncedAt = Date.now() - PUSH_DEVICE_SYNC_TTL_MS - 1000;
    localStorage.setItem(PUSH_DEVICE_SYNC_STORAGE_KEY, JSON.stringify(parsed));

    renderHook(() => usePushRegistration(true), { wrapper: Wrapper });
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockRegister).toHaveBeenCalledTimes(3);
  });

  it("thao tác bấm nút enable() luôn cưỡng bức đồng bộ bất kể cache dedup", async () => {
    const { result } = renderHook(() => usePushRegistration(true), { wrapper: Wrapper });
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockRegister).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.enable();
    });
    expect(mockRegister).toHaveBeenCalledTimes(2);
  });

  it("đổi tài khoản phải đồng bộ lại dù token/nhãn còn trong TTL", async () => {
    const first = renderHook(() => usePushRegistration(true), { wrapper: Wrapper });
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockRegister).toHaveBeenCalledTimes(1);
    first.unmount();
    currentOwnerId = "user-b";
    renderHook(() => usePushRegistration(true), { wrapper: Wrapper });
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockRegister).toHaveBeenCalledTimes(2);
    expect(JSON.parse(localStorage.getItem(PUSH_DEVICE_SYNC_STORAGE_KEY) ?? "{}").ownerId).toBe(
      "user-b",
    );
  });

  it("mốc tương lai không ngăn đồng bộ vô thời hạn khi đồng hồ bị lùi", async () => {
    const first = renderHook(() => usePushRegistration(true), { wrapper: Wrapper });
    await act(async () => {
      await Promise.resolve();
    });
    first.unmount();
    const stored = JSON.parse(localStorage.getItem(PUSH_DEVICE_SYNC_STORAGE_KEY) ?? "{}");
    stored.syncedAt = Date.now() + PUSH_DEVICE_SYNC_TTL_MS;
    localStorage.setItem(PUSH_DEVICE_SYNC_STORAGE_KEY, JSON.stringify(stored));
    renderHook(() => usePushRegistration(true), { wrapper: Wrapper });
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockRegister).toHaveBeenCalledTimes(2);
  });

  it("người dùng bấm bật gặp lỗi API thì giữ lỗi để thử lại, không rò rejection", async () => {
    const view = renderHook(() => usePushRegistration(true), { wrapper: Wrapper });
    await act(async () => {
      await Promise.resolve();
    });
    const failure = new Error("register failed");
    mockRegister.mockRejectedValueOnce(failure);
    await act(async () => {
      await expect(view.result.current.enable()).resolves.toBeUndefined();
    });
    expect(view.result.current.error).toBe(failure);
    expect(view.result.current.busy).toBe(false);
    await act(async () => {
      await view.result.current.enable();
    });
    expect(view.result.current.error).toBeNull();
  });

  it("quyền đăng ký vừa tải xong cập nhật permission thay vì giữ unsupported", async () => {
    const view = renderHook(({ enabled }) => usePushRegistration(enabled), {
      wrapper: Wrapper,
      initialProps: { enabled: false },
    });
    expect(view.result.current.permission).toBe("granted");
    expect(mockRegister).not.toHaveBeenCalled();
    await act(async () => {
      await view.result.current.enable();
    });
    expect(Notification.requestPermission).not.toHaveBeenCalled();
    view.rerender({ enabled: true });
    await act(async () => {
      await Promise.resolve();
    });
    expect(view.result.current.permission).toBe("granted");
  });

  it("lấy token của A trả muộn sau đổi B không gửi đăng ký của A", async () => {
    let resolveA!: (token: string) => void;
    mockGetPushToken
      .mockReturnValueOnce(
        new Promise<string>((resolve) => {
          resolveA = resolve;
        }),
      )
      .mockResolvedValue("token-b");
    const view = renderHook(() => usePushRegistration(true), { wrapper: Wrapper });
    currentOwnerId = "user-b";
    act(() => activeClient.setQueryData(authKeys.me(), { user: { id: "user-b" } }));
    view.rerender();
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockRegister).toHaveBeenCalledExactlyOnceWith("token-b", expect.any(String));
    await act(async () => {
      resolveA("token-a");
      await Promise.resolve();
    });
    expect(mockRegister).toHaveBeenCalledOnce();
    expect(JSON.parse(localStorage.getItem(PUSH_DEVICE_SYNC_STORAGE_KEY) ?? "{}").ownerId).toBe(
      "user-b",
    );
  });
});
