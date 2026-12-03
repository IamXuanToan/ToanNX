// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { createCrudService } from "@/shares/lib/api/create-crud-service";

vi.mock("@/shares/lib/api/csrf", () => ({
  CSRF_HEADER_NAME: "X-CSRFToken",
  ensureCsrfToken: vi.fn().mockResolvedValue("csrf-test"),
}));

afterEach(() => vi.unstubAllGlobals());

describe("CRUD service: giữ nguyên JSON nghiệp vụ", () => {
  it.each(["list", "listAll"] as const)("%s giữ opaqueKeys khi đọc danh sách", async (method) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            success: true,
            data: [{ custom_config: { exact_key: "Giữ nguyên" } }],
            meta: {},
          }),
        ),
      ),
    );
    const service = createCrudService<{ customConfig: Record<string, string> }>("/test", {
      opaqueKeys: ["customConfig"],
    });
    const result = await service[method]({});
    const items = Array.isArray(result) ? result : result.items;
    expect(items[0].customConfig).toEqual({ exact_key: "Giữ nguyên" });
  });

  it("bulkUpdate giữ opaqueKeys và dùng đúng danh sách ID được truyền riêng", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ success: true, data: { count: 1 }, meta: {} })),
      );
    vi.stubGlobal("fetch", fetchMock);
    const service = createCrudService("/test", { opaqueKeys: ["customConfig"] });
    await expect(
      service.bulkUpdate(["selected-id"], {
        ids: ["unexpected-id"],
        customConfig: { exactKey: "Giữ nguyên" },
      }),
    ).resolves.toBe(1);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body).toEqual({ ids: ["selected-id"], custom_config: { exactKey: "Giữ nguyên" } });
  });
});
