// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/shares/lib/api/api-client";
import { CLIENT_ERROR_CODES } from "@/shares/constants/client-error-codes";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("apiClient: xác minh cấu trúc response", () => {
  it.each([429, 503])("response thô HTTP %s phải ném lỗi để UI có thể thử lại", async (status) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ success: false, error: { code: "TEMPORARY_ERROR", message: "Retry" } }),
          {
            status,
          },
        ),
      ),
    );
    await expect(apiClient.getResponse("/system/attachments/file/content")).rejects.toMatchObject({
      status,
      code: "TEMPORARY_ERROR",
    });
  });

  it("cho phép caller chủ động gộp 403/404 mà vẫn giữ response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
    await expect(
      apiClient.getResponse("/system/attachments/file/content", {}, [404]),
    ).resolves.toMatchObject({
      status: 404,
    });
  });

  it("response thô vẫn giới hạn thời gian đọc body lỗi", async () => {
    vi.useFakeTimers();
    const response = new Response(null, { status: 503 });
    vi.spyOn(response, "json").mockImplementation(() => new Promise(() => undefined));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
    const pending = apiClient
      .getResponse("/system/attachments/file/content", { timeoutMs: 20 })
      .catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(21);
    expect(await pending).toMatchObject({ code: CLIENT_ERROR_CODES.timeout });
  });

  it.each([null, [], 42, "plain text", true, {}, { success: true }])(
    "response sai envelope %j phải thành INVALID_RESPONSE",
    async (payload) => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue(
          new Response(JSON.stringify(payload), {
            status: 200,
            headers: { "Content-Type": "application/json", "X-Request-ID": "bad-envelope" },
          }),
        ),
      );
      await expect(apiClient.get("/system/currencies")).rejects.toMatchObject({
        code: CLIENT_ERROR_CODES.invalidResponse,
        requestId: "bad-envelope",
      });
    },
  );

  it("data null là response thành công hợp lệ", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(new Response(JSON.stringify({ success: true, data: null, meta: {} }))),
    );
    await expect(apiClient.get("/system/currencies")).resolves.toMatchObject({ data: null });
  });

  it("giữ mã lỗi backend, field errors và request ID khi envelope lỗi hợp lệ", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: false,
            error: {
              code: "VALIDATION_ERROR",
              message: "Dữ liệu không hợp lệ",
              details: { name: ["Tên bắt buộc"] },
              request_id: "backend-id",
            },
          }),
          { status: 400 },
        ),
      ),
    );
    await expect(apiClient.get("/system/currencies")).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      details: { name: ["Tên bắt buộc"] },
      requestId: "backend-id",
    });
  });
});
