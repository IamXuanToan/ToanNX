// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { safeFetch, waitWithTimeout } from "@/shares/lib/api/safe-fetch";
import { CLIENT_ERROR_CODES } from "@/shares/constants/client-error-codes";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("safeFetch: vòng đời request nền", () => {
  it("promise thành công dọn timer của deadline dùng chung", async () => {
    vi.useFakeTimers();
    await expect(waitWithTimeout(Promise.resolve("ok"), 50)).resolves.toBe("ok");
    expect(vi.getTimerCount()).toBe(0);
  });
  it("deadline nhận lỗi trả muộn sau timeout và dọn timer", async () => {
    vi.useFakeTimers();
    let rejectLate!: (error: Error) => void;
    const pending = waitWithTimeout(
      new Promise<string>((_, reject) => {
        rejectLate = reject;
      }),
      20,
    ).catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(21);
    expect(await pending).toMatchObject({ code: CLIENT_ERROR_CODES.timeout });
    rejectLate(new Error("late failure"));
    await vi.advanceTimersByTimeAsync(0);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("callback dừng transport lỗi được trả qua promise, không thoát khỏi timer", async () => {
    vi.useFakeTimers();
    const failure = new Error("cannot stop transport");
    const pending = waitWithTimeout(new Promise<never>(() => undefined), 20, () => {
      throw failure;
    }).catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(21);
    expect(await pending).toBe(failure);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("hủy chờ vẫn giữ deadline của fetch nền", async () => {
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
    const pending = safeFetch("https://example.invalid/data", {
      signal: controller.signal,
      timeoutMs: 50,
    });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ code: CLIENT_ERROR_CODES.cancelled });
    expect(fetchSignal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(50);
    expect(fetchSignal?.aborted).toBe(true);
  });

  it("fetch hoàn tất sau khi hủy phải dọn timer", async () => {
    vi.useFakeTimers();
    let finish!: (response: Response) => void;
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise<Response>((resolve) => (finish = resolve))),
    );
    const controller = new AbortController();
    const pending = safeFetch("https://example.invalid/data", {
      signal: controller.signal,
      timeoutMs: 50,
    });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ code: CLIENT_ERROR_CODES.cancelled });
    finish(new Response("{}"));
    await vi.advanceTimersByTimeAsync(0);
    expect(vi.getTimerCount()).toBe(0);
  });
});
