// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/shares/lib/api/api-client";
import { AUTH_ERROR_CODES } from "@/shares/constants/auth-error-codes";
import { CLIENT_ERROR_CODES } from "@/shares/constants/client-error-codes";
import { SESSION_API_PATHS } from "@/shares/lib/api/session-paths";
import { useAuthStore } from "@/store/auth-store";

const mocks = vi.hoisted(() => ({ csrf: vi.fn().mockResolvedValue("test-csrf") }));
vi.mock("@/shares/lib/api/csrf", () => ({
  CSRF_HEADER_NAME: "X-CSRFToken",
  ensureCsrfToken: mocks.csrf,
}));

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.getState().resetSession();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/**
 * Dựng lỗi theo envelope backend để kiểm luồng refresh thực của API client.
 * @param status - Mã HTTP lỗi.
 * @param code - Mã lỗi ổn định của backend.
 * @returns Response JSON lỗi, dùng riêng cho mỗi lượt fetch.
 */
function failure(status: number, code: string): Response {
  return new Response(JSON.stringify({ success: false, error: { code, message: code } }), {
    status,
  });
}

/**
 * Dựng response thành công cho refresh và request được thử lại.
 * @returns Response có envelope thành công hợp lệ.
 */
function success(): Response {
  return new Response(
    JSON.stringify({ success: true, data: { id: "retained-session" }, meta: {} }),
  );
}

describe("apiClient: phân biệt mất phiên và lỗi tạm khi refresh", () => {
  it("hủy chờ refresh dùng chung phải trả cancelled ngay, không chờ refresh hoàn tất", async () => {
    vi.useFakeTimers();
    let finishRefresh!: (response: Response) => void;
    let announceRefresh!: () => void;
    const started = new Promise<void>((resolve) => (announceRefresh = resolve));
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(failure(401, AUTH_ERROR_CODES.tokenExpired))
        .mockImplementationOnce(() => {
          announceRefresh();
          return new Promise<Response>((resolve) => (finishRefresh = resolve));
        }),
    );
    const controller = new AbortController();
    const outcome = apiClient.get("/system/auth/me", { signal: controller.signal }).then(
      () => ({ code: "UNEXPECTED_SUCCESS" }),
      (error: { code: string }) => ({ code: error.code }),
    );
    await started;
    try {
      controller.abort();
      await vi.advanceTimersByTimeAsync(0);
      expect(await Promise.race([outcome, Promise.resolve({ code: "STILL_PENDING" })])).toEqual({
        code: CLIENT_ERROR_CODES.cancelled,
      });
    } finally {
      finishRefresh(failure(401, "AUTH_REFRESH_INVALID"));
      await vi.advanceTimersByTimeAsync(0);
    }
    expect(useAuthStore.getState().sessionExpired).toBe(false);
  });

  it("lỗi mạng khi refresh không được đánh dấu phiên hết hạn", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(failure(401, AUTH_ERROR_CODES.tokenExpired))
        .mockRejectedValueOnce(new TypeError("Network unavailable")),
    );
    await expect(apiClient.get("/system/auth/me")).rejects.toMatchObject({
      code: CLIENT_ERROR_CODES.network,
    });
    expect(useAuthStore.getState().sessionExpired).toBe(false);
  });

  it("máy chủ refresh lỗi 503 giữ phiên và trả lỗi backend cho UI thử lại", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(failure(401, AUTH_ERROR_CODES.tokenExpired))
        .mockResolvedValueOnce(failure(503, "SERVICE_UNAVAILABLE")),
    );
    await expect(apiClient.get("/system/auth/me")).rejects.toMatchObject({
      status: 503,
      code: "SERVICE_UNAVAILABLE",
    });
    expect(useAuthStore.getState().sessionExpired).toBe(false);
  });

  it("CSRF bị xoay khi refresh phải lấy token mới và thử lại một lần", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(failure(401, AUTH_ERROR_CODES.tokenExpired))
      .mockResolvedValueOnce(failure(403, AUTH_ERROR_CODES.csrfFailed))
      .mockResolvedValueOnce(success())
      .mockResolvedValueOnce(success());
    vi.stubGlobal("fetch", fetchMock);
    await expect(apiClient.get("/system/auth/me")).resolves.toMatchObject({
      data: { id: "retained-session" },
    });
    expect(mocks.csrf).toHaveBeenCalledWith(true);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(useAuthStore.getState().sessionExpired).toBe(false);
  });

  it("refresh trả 401 mới đánh dấu hết phiên", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(failure(401, AUTH_ERROR_CODES.tokenExpired))
        .mockResolvedValueOnce(failure(401, "AUTH_REFRESH_INVALID")),
    );
    await expect(apiClient.get("/system/auth/me")).rejects.toMatchObject({ status: 401 });
    expect(useAuthStore.getState().sessionExpired).toBe(true);
  });

  it("refresh conflict hợp lệ thử lại request bằng cookie mới", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(failure(401, AUTH_ERROR_CODES.tokenExpired))
      .mockResolvedValueOnce(failure(409, AUTH_ERROR_CODES.refreshConflict))
      .mockResolvedValueOnce(success());
    vi.stubGlobal("fetch", fetchMock);
    await expect(apiClient.get("/system/auth/me")).resolves.toMatchObject({
      data: { id: "retained-session" },
    });
    expect(fetchMock.mock.calls[1]?.[0]).toContain(SESSION_API_PATHS.refresh);
  });

  it("query đã hủy trong lúc refresh không phát cảnh báo hết phiên muộn", async () => {
    let finishRefresh!: (response: Response) => void;
    let announceRefresh!: () => void;
    const refreshStarted = new Promise<void>((resolve) => (announceRefresh = resolve));
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(failure(401, AUTH_ERROR_CODES.tokenExpired))
        .mockImplementationOnce(() => {
          announceRefresh();
          return new Promise<Response>((resolve) => (finishRefresh = resolve));
        }),
    );
    const controller = new AbortController();
    const pending = apiClient.get("/system/auth/me", { signal: controller.signal });
    await refreshStarted;
    controller.abort();
    finishRefresh(failure(401, "AUTH_REFRESH_INVALID"));
    await expect(pending).rejects.toMatchObject({ code: CLIENT_ERROR_CODES.cancelled });
    expect(useAuthStore.getState().sessionExpired).toBe(false);
  });
});
