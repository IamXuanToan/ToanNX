// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { emailTemplateKeys } from "@/modules/system/constants/query-keys";
import { useEmailTemplate } from "@/modules/system/hooks/use-email-template";

const mocks = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/shares/lib/api/api-client", () => ({ apiClient: { get: mocks.get } }));

let client: QueryClient;

/** Bọc hook trong cache của ca kiểm. @param props - Nội dung hook. @returns Query provider. */
function Wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  vi.clearAllMocks();
});
afterEach(cleanup);

describe("Chi tiết mẫu email trong Portal", () => {
  it("gửi portal_only và không tái sử dụng dữ liệu AUTH trong cache Admin", async () => {
    client.setQueryData(emailTemplateKeys.detail("template-id"), { category: "AUTH" });
    mocks.get.mockResolvedValue({ data: { id: "template-id", category: "CUSTOM" } });
    const { result } = renderHook(() => useEmailTemplate("template-id", true, true), {
      wrapper: Wrapper,
    });
    expect(result.current.data).toBeUndefined();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.category).toBe("CUSTOM");
    expect(mocks.get).toHaveBeenCalledWith("/system/email-templates/template-id", {
      query: { portalOnly: true },
      signal: expect.any(AbortSignal),
    });
    expect(client.getQueryData(emailTemplateKeys.detail("template-id"))).toEqual({
      category: "AUTH",
    });
  });

  it("giữ request Admin thông thường khi không bật ngữ cảnh Portal", async () => {
    mocks.get.mockResolvedValue({ data: { id: "admin-id", category: "AUTH" } });
    const { result } = renderHook(() => useEmailTemplate("admin-id"), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mocks.get).toHaveBeenCalledWith("/system/email-templates/admin-id", {
      signal: expect.any(AbortSignal),
      opaqueKeys: undefined,
    });
  });
});
