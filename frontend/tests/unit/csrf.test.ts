// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CLIENT_ERROR_CODES } from "@/shares/constants/client-error-codes";
import { env } from "@/shares/config/env";

beforeEach(() => {
  vi.resetModules();
  document.cookie = "csrftoken=; Max-Age=0; path=/";
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("CSRF: deadline và single-flight", () => {
  it("body CSRF treo sau headers vẫn kết thúc theo deadline API", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(new ReadableStream())));
    const { ensureCsrfToken } = await import("@/shares/lib/api/csrf");
    const outcome = ensureCsrfToken().then(
      () => ({ code: "UNEXPECTED_SUCCESS" }),
      (error: { code: string }) => ({ code: error.code }),
    );
    await vi.advanceTimersByTimeAsync(env.apiTimeoutMs);
    expect(await Promise.race([outcome, Promise.resolve({ code: "STILL_PENDING" })])).toEqual({
      code: CLIENT_ERROR_CODES.timeout,
    });
  });

  it("endpoint treo phải trả lỗi timeout và giải phóng single-flight để thử lại", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn((_: RequestInfo | URL, init?: RequestInit) => {
      return new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener("abort", () =>
          reject(new DOMException("Timeout", "AbortError")),
        );
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    const { ensureCsrfToken } = await import("@/shares/lib/api/csrf");
    const pending = ensureCsrfToken();
    const outcome = pending.then(
      (token) => ({ token, code: undefined }),
      (error: { code: string }) => ({ token: undefined, code: error.code }),
    );
    await vi.advanceTimersByTimeAsync(env.apiTimeoutMs);
    expect(await Promise.race([outcome, Promise.resolve({ code: "STILL_PENDING" })])).toMatchObject(
      {
        code: CLIENT_ERROR_CODES.timeout,
      },
    );
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ data: { csrf_token: "csrf-after-timeout" } })),
    );
    await expect(ensureCsrfToken()).resolves.toBe("csrf-after-timeout");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("hai caller cùng lúc dùng một request và nhận cùng token", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ data: { csrf_token: "csrf-shared" } })));
    vi.stubGlobal("fetch", fetchMock);
    const { ensureCsrfToken } = await import("@/shares/lib/api/csrf");
    await expect(Promise.all([ensureCsrfToken(), ensureCsrfToken()])).resolves.toEqual([
      "csrf-shared",
      "csrf-shared",
    ]);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
