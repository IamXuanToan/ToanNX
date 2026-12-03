// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/shares/lib/api/api-client";
import { ApiError } from "@/shares/lib/api/api-error";
import { CLIENT_ERROR_CODES } from "@/shares/constants/client-error-codes";

/**
 * Hủy từ bên ngoài (React Query) không được abort `fetch`: abort làm lý do hủy lọt vào promise không ai bắt và
 * Next dev báo "Runtime Error: cancelled". `apiClient` chỉ trả lỗi `REQUEST_CANCELLED` của chính nó.
 */
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("apiClient: hủy request", () => {
  it.each(["json", "blob"])("đọc body %s bị treo vẫn phải chịu timeout", async (kind) => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(new ReadableStream())));
    const pending =
      kind === "json"
        ? apiClient.get("/system/currencies", { timeoutMs: 50 })
        : apiClient.getBlob("/system/attachments/file/content", { timeoutMs: 50 });
    const outcome = pending.then(
      () => ({ code: "UNEXPECTED_SUCCESS" }),
      (error: ApiError) => ({ code: error.code }),
    );
    await vi.advanceTimersByTimeAsync(50);
    expect(await Promise.race([outcome, Promise.resolve({ code: "STILL_PENDING" })])).toEqual({
      code: CLIENT_ERROR_CODES.timeout,
    });
  });

  it("hủy sau khi nhận headers vẫn dừng chờ body JSON", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(new ReadableStream())));
    const controller = new AbortController();
    const pending = apiClient.get("/system/currencies", {
      signal: controller.signal,
      timeoutMs: 50,
    });
    const outcome = pending.then(
      () => ({ code: "UNEXPECTED_SUCCESS" }),
      (error: ApiError) => ({ code: error.code }),
    );
    await vi.advanceTimersByTimeAsync(0);
    controller.abort();
    await vi.advanceTimersByTimeAsync(0);
    expect(await Promise.race([outcome, Promise.resolve({ code: "STILL_PENDING" })])).toEqual({
      code: CLIENT_ERROR_CODES.cancelled,
    });
    await vi.advanceTimersByTimeAsync(50);
  });

  it("request còn chạy nền sau khi hủy vẫn bị timeout theo cấu hình", async () => {
    vi.useFakeTimers();
    let fetchSignal: AbortSignal | undefined;
    vi.stubGlobal(
      "fetch",
      vi.fn((_: RequestInfo | URL, init?: RequestInit) => {
        fetchSignal = init?.signal ?? undefined;
        return new Promise<Response>(() => undefined);
      }),
    );
    const controller = new AbortController();
    const pending = apiClient.get("/system/currencies", {
      signal: controller.signal,
      timeoutMs: 50,
    });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ code: CLIENT_ERROR_CODES.cancelled });
    expect(fetchSignal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(50);
    expect(fetchSignal?.aborted).toBe(true);
    expect(fetchSignal?.reason).toBe("timeout");
  });

  it("hủy giữa chừng: reject REQUEST_CANCELLED và không abort fetch", async () => {
    let fetchSignal: AbortSignal | undefined;
    const fetchMock = vi.fn((_: RequestInfo | URL, init?: RequestInit) => {
      fetchSignal = init?.signal ?? undefined;
      return new Promise<Response>(() => undefined);
    });
    vi.stubGlobal("fetch", fetchMock);
    const controller = new AbortController();

    const pending = apiClient.get("/system/currencies", { signal: controller.signal });
    controller.abort();

    await expect(pending).rejects.toMatchObject({ code: CLIENT_ERROR_CODES.cancelled });
    await expect(pending).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchSignal?.aborted).toBe(false);
  });

  it("tín hiệu đã hủy từ trước: reject ngay, không gọi fetch", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const controller = new AbortController();
    controller.abort();

    await expect(
      apiClient.get("/system/currencies", { signal: controller.signal }),
    ).rejects.toMatchObject({ code: CLIENT_ERROR_CODES.cancelled });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("không hủy: trả dữ liệu bình thường", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ success: true, data: [{ id: "1" }], meta: {} }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
      ),
    );

    const result = await apiClient.get<{ id: string }[]>("/system/currencies", {
      signal: new AbortController().signal,
    });
    expect(result.data).toEqual([{ id: "1" }]);
  });
});
