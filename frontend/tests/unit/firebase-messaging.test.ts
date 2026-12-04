// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CLIENT_ERROR_CODES } from "@/shares/constants/client-error-codes";
import {
  deletePushToken,
  getPushToken,
  NOTIFICATION_SW_PATH,
} from "@/shares/lib/firebase-messaging";
const mocks = vi.hoisted(() => ({
  config: {
    firebaseProjectId: "qa-project",
    firebaseVapidKey: "public-qa-vapid",
    firebaseApiKey: "public-qa-api",
    firebaseMessagingSenderId: "qa-sender",
    firebaseAppId: "qa-app",
  },
  app: { name: "qa" },
  messaging: { app: "qa" },
  registration: { scope: "http://localhost/", pushManager: { getSubscription: vi.fn() } },
  getApps: vi.fn(),
  initializeApp: vi.fn(),
  getMessaging: vi.fn(),
  getToken: vi.fn(),
  deleteToken: vi.fn(),
  register: vi.fn(),
  getRegistration: vi.fn(),
  unsubscribe: vi.fn(),
}));
vi.mock("@/shares/config/env", () => ({ env: mocks.config }));
vi.mock("firebase/app", () => ({ getApps: mocks.getApps, initializeApp: mocks.initializeApp }));
vi.mock("firebase/messaging", () => ({
  getMessaging: mocks.getMessaging,
  getToken: mocks.getToken,
  deleteToken: mocks.deleteToken,
}));
beforeEach(() => {
  mocks.config.firebaseProjectId = "qa-project";
  mocks.getApps.mockReturnValue([]);
  mocks.initializeApp.mockReturnValue(mocks.app);
  mocks.getMessaging.mockReturnValue(mocks.messaging);
  mocks.getToken.mockResolvedValue("fake-device-token");
  mocks.deleteToken.mockResolvedValue(true);
  mocks.register.mockResolvedValue(mocks.registration);
  mocks.getRegistration.mockResolvedValue(mocks.registration);
  mocks.registration.pushManager.getSubscription.mockResolvedValue({
    unsubscribe: mocks.unsubscribe,
  });
  mocks.unsubscribe.mockResolvedValue(true);
  vi.stubGlobal("Notification", { permission: "granted" });
  vi.stubGlobal("PushManager", {});
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: { register: mocks.register, getRegistration: mocks.getRegistration },
  });
});
afterEach(async () => {
  vi.useRealTimers();
  await deletePushToken().catch(() => undefined);
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});
describe("Firebase Messaging", () => {
  it.each([0, 5001])(
    "token A trả muộn sau logout phải dọn trước lượt B (chờ %s ms)",
    async (delay) => {
      vi.useFakeTimers();
      const events: string[] = [];
      let resolveA!: (token: string) => void;
      mocks.getToken
        .mockImplementationOnce(() => {
          events.push("token-a");
          return new Promise<string>((done) => {
            resolveA = done;
          });
        })
        .mockImplementationOnce(async () => {
          events.push("token-b");
          return "token-b";
        });
      mocks.deleteToken.mockImplementation(async () => {
        events.push("sdk-cleanup");
        return true;
      });
      const first = getPushToken().catch((error: unknown) => error);
      await vi.advanceTimersByTimeAsync(0);
      const cleanup = deletePushToken().catch((error: unknown) => error);
      await vi.advanceTimersByTimeAsync(delay);
      const second = getPushToken();
      resolveA("token-a");
      await vi.advanceTimersByTimeAsync(0);
      const [firstResult, cleanupResult, secondResult] = await Promise.all([
        first,
        cleanup,
        second,
      ]);
      vi.useRealTimers();
      expect(firstResult).toMatchObject({
        code: delay ? CLIENT_ERROR_CODES.timeout : CLIENT_ERROR_CODES.cancelled,
      });
      if (delay) expect(cleanupResult).toMatchObject({ code: CLIENT_ERROR_CODES.timeout });
      else expect(cleanupResult).toBeUndefined();
      expect(secondResult).toBe("token-b");
      expect(events).toEqual(["token-a", "sdk-cleanup", "token-b"]);
    },
  );

  it("xóa token SDK chậm chỉ giữ caller 5 giây và vẫn khóa thứ tự trước lượt mới", async () => {
    await getPushToken();
    vi.useFakeTimers();
    let finishCleanup!: (value: boolean) => void;
    mocks.deleteToken.mockReturnValue(
      new Promise<boolean>((done) => {
        finishCleanup = done;
      }),
    );
    const cleanup = deletePushToken().catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(5001);
    const outcome = await cleanup;
    const next = getPushToken();
    await vi.advanceTimersByTimeAsync(0);
    const callsBeforeCleanup = mocks.getToken.mock.calls.length;
    finishCleanup(true);
    await vi.advanceTimersByTimeAsync(0);
    await next;
    vi.useRealTimers();
    expect(outcome).toMatchObject({ code: CLIENT_ERROR_CODES.timeout });
    expect(callsBeforeCleanup).toBe(1);
    expect(mocks.getToken).toHaveBeenCalledTimes(2);
  });
  it("SDK chậm chỉ giữ caller tối đa 5 giây, retry không tạo SDK song song", async () => {
    vi.useFakeTimers();
    let resolve!: (token: string) => void;
    mocks.getToken.mockReturnValue(
      new Promise<string>((done) => {
        resolve = done;
      }),
    );
    let firstResult: unknown, secondResult: unknown;
    const first = getPushToken().then(
      (value) => {
        firstResult = value;
      },
      (error: unknown) => {
        firstResult = error;
      },
    );
    await vi.advanceTimersByTimeAsync(5001);
    const firstAtDeadline = firstResult;
    const second = getPushToken().then(
      (value) => {
        secondResult = value;
      },
      (error: unknown) => {
        secondResult = error;
      },
    );
    await vi.advanceTimersByTimeAsync(5001);
    const secondAtDeadline = secondResult;
    resolve("late-token");
    await vi.advanceTimersByTimeAsync(0);
    await Promise.all([first, second]);
    vi.useRealTimers();
    expect(firstAtDeadline).toMatchObject({ code: CLIENT_ERROR_CODES.timeout });
    expect(secondAtDeadline).toMatchObject({ code: CLIENT_ERROR_CODES.timeout });
    expect(mocks.getToken).toHaveBeenCalledOnce();
  });
  it("chuông và thẻ cài đặt cùng lấy token chỉ gọi SDK một lần", async () => {
    let resolve!: (token: string) => void;
    mocks.getToken.mockReturnValue(
      new Promise<string>((done) => {
        resolve = done;
      }),
    );
    const first = getPushToken();
    const second = getPushToken();
    await vi.waitFor(() => expect(mocks.getToken).toHaveBeenCalled());
    const calls = mocks.getToken.mock.calls.length;
    resolve("same-token");
    await expect(Promise.all([first, second])).resolves.toEqual(["same-token", "same-token"]);
    expect(calls).toBe(1);
  });
  it("sau F5 vẫn hủy subscription cũ, không tạo app/token/default worker để dọn", async () => {
    await deletePushToken();
    expect(mocks.getRegistration).toHaveBeenCalledExactlyOnceWith(NOTIFICATION_SW_PATH);
    expect(mocks.unsubscribe).toHaveBeenCalledOnce();
    expect(mocks.initializeApp).not.toHaveBeenCalled();
    expect(mocks.deleteToken).not.toHaveBeenCalled();
    expect(mocks.getToken).not.toHaveBeenCalled();
    expect(mocks.register).not.toHaveBeenCalled();
  });
  it("app đã có thì dùng lại khi lấy token", async () => {
    mocks.getApps.mockReturnValue([mocks.app]);
    await getPushToken();
    expect(mocks.initializeApp).not.toHaveBeenCalled();
  });
  it("SDK chỉ xóa token khi instance đã biết worker của repo, native unsubscribe chạy trước", async () => {
    await expect(getPushToken()).resolves.toBe("fake-device-token");
    expect(mocks.register).toHaveBeenCalledExactlyOnceWith(NOTIFICATION_SW_PATH);
    expect(mocks.getToken).toHaveBeenCalledExactlyOnceWith(mocks.messaging, {
      vapidKey: mocks.config.firebaseVapidKey,
      serviceWorkerRegistration: mocks.registration,
    });
    await deletePushToken();
    expect(mocks.deleteToken).toHaveBeenCalledExactlyOnceWith(mocks.messaging);
    expect(mocks.unsubscribe.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.deleteToken.mock.invocationCallOrder[0],
    );
  });
  it("mất quyền vẫn hủy subscription cũ mà không xin token mới", async () => {
    vi.stubGlobal("Notification", { permission: "denied" });
    await expect(getPushToken()).resolves.toBeNull();
    await deletePushToken();
    expect(mocks.getToken).not.toHaveBeenCalled();
    expect(mocks.unsubscribe).toHaveBeenCalledOnce();
  });
  it("bỏ cấu hình Firebase vẫn dọn subscription cũ, không tải SDK lấy token", async () => {
    mocks.config.firebaseProjectId = "";
    await expect(getPushToken()).resolves.toBeNull();
    await deletePushToken();
    expect(mocks.initializeApp).not.toHaveBeenCalled();
    expect(mocks.getToken).not.toHaveBeenCalled();
    expect(mocks.unsubscribe).toHaveBeenCalledOnce();
  });
  it("chưa từng đăng ký không tạo worker mới", async () => {
    mocks.getRegistration.mockResolvedValue(undefined);
    await deletePushToken();
    expect(mocks.register).not.toHaveBeenCalled();
    expect(mocks.deleteToken).not.toHaveBeenCalled();
    expect(mocks.unsubscribe).not.toHaveBeenCalled();
  });
  it("unsubscribe lỗi vẫn cố dọn qua instance SDK đang có", async () => {
    await getPushToken();
    const failure = new Error("unsubscribe failed");
    mocks.unsubscribe.mockRejectedValue(failure);
    await expect(deletePushToken()).rejects.toBe(failure);
    expect(mocks.deleteToken).toHaveBeenCalledOnce();
  });
  it("SDK lỗi không bỏ qua hủy subscription phía trình duyệt", async () => {
    await getPushToken();
    const failure = new Error("SDK failed");
    mocks.deleteToken.mockRejectedValue(failure);
    await expect(deletePushToken()).rejects.toBe(failure);
    expect(mocks.unsubscribe).toHaveBeenCalledOnce();
  });
});
