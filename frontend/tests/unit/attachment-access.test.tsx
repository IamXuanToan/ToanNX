// @vitest-environment jsdom
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useAttachmentAccess } from "@/modules/system/hooks/use-attachment-access";
import { useFileAccess } from "@/modules/system/components/attachment/hooks/use-file-access";
import { attachmentService } from "@/modules/system/services/attachment.service";
import { SYSTEM_API_ENDPOINTS } from "@/modules/system/constants/api-endpoints";
import { apiClient } from "@/shares/lib/api/api-client";
import { env } from "@/shares/config/env";
import { ApiError } from "@/shares/lib/api/api-error";

const navigation = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => navigation }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("Kiểm quyền mở tệp qua service", () => {
  it("lỗi máy chủ giữ trạng thái lỗi riêng và có thể thử lại, 404 mới là thiếu quyền", async () => {
    const failure = new ApiError({ status: 503, code: "SERVER_ERROR", message: "Retry" });
    vi.spyOn(attachmentService, "checkAccess")
      .mockRejectedValueOnce(failure)
      .mockResolvedValueOnce({ status: "forbidden", contentUrl: "/content" });
    const client = new QueryClient();
    /** Cấp cache riêng. @param props - Nội dung hook. @returns Query provider của ca kiểm thử. */
    function Wrapper({ children }: { children: ReactNode }) {
      return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    }
    const { result } = renderHook(() => useFileAccess("file-id"), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.error).toBe(failure);
    await result.current.onRetry();
    await waitFor(() => expect(result.current.status).toBe("forbidden"));
    expect(result.current.error).toBeNull();
    expect(navigation.replace).not.toHaveBeenCalled();
    client.clear();
  });

  it("401 giữ màn chờ trong khi chuyển đăng nhập và bảo toàn query quay lại", async () => {
    window.history.replaceState({}, "", "/vi/tep/file-id?source=chat");
    vi.spyOn(attachmentService, "checkAccess").mockResolvedValue({
      status: "unauthenticated",
      contentUrl: "/content",
    });
    const client = new QueryClient();
    /** Cấp cache riêng. @param props - Nội dung hook. @returns Query provider của ca kiểm thử. */
    function Wrapper({ children }: { children: ReactNode }) {
      return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    }
    const { result } = renderHook(() => useFileAccess("file-id"), { wrapper: Wrapper });
    await waitFor(() =>
      expect(navigation.replace).toHaveBeenCalledWith(
        expect.objectContaining({
          query: { next: "/vi/tep/file-id?source=chat" },
        }),
      ),
    );
    expect(result.current.status).toBe("checking");
    client.clear();
  });

  it.each([
    [204, "default", "opening"],
    [200, "default", "opening"],
    [0, "opaqueredirect", "opening"],
    [401, "default", "unauthenticated"],
    [403, "default", "forbidden"],
    [404, "default", "forbidden"],
  ])("status=%s, type=%s chỉ trả trạng thái và URL API", async (status, type, expected) => {
    const response = new Response(null, { status: status || 200 });
    Object.defineProperty(response, "type", { value: type });
    const probe = vi.spyOn(apiClient, "getResponse").mockResolvedValue(response);
    const signal = new AbortController().signal;
    const result = await attachmentService.checkAccess("file-id", signal);
    expect(probe).toHaveBeenCalledExactlyOnceWith(
      SYSTEM_API_ENDPOINTS.attachmentContent("file-id"),
      {
        redirect: "manual",
        signal,
        query: { checkAccess: true },
      },
      [401, 403, 404],
    );
    expect(result).toEqual({
      status: expected,
      contentUrl: `${env.apiBaseUrl}${SYSTEM_API_ENDPOINTS.attachmentContent("file-id")}`,
    });
  });

  it("React Query chuyển signal xuống service và hủy chờ khi trang unmount", async () => {
    const probe = vi
      .spyOn(attachmentService, "checkAccess")
      .mockImplementation(() => new Promise(() => undefined));
    const client = new QueryClient();
    /**
     * Cấp cache riêng cho trang kiểm quyền trong test.
     * @param props - Nội dung hook được bọc bởi QueryClient.
     * @returns Context có vòng đời chỉ trong ca kiểm thử.
     */
    function Wrapper({ children }: { children: ReactNode }) {
      return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    }
    const { result, unmount } = renderHook(() => useAttachmentAccess("file-id"), {
      wrapper: Wrapper,
    });
    await waitFor(() => expect(probe).toHaveBeenCalledOnce());
    const signal = probe.mock.calls[0]?.[1];
    expect(result.current.isPending).toBe(true);
    expect(signal?.aborted).toBe(false);
    unmount();
    expect(signal?.aborted).toBe(true);
    client.clear();
  });
});
