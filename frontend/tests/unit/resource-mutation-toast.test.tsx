// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import messages from "@/messages/vi.json";
import { useResourceMutation } from "@/shares/hooks/use-resource-mutation";
import { createCancelledError } from "@/shares/lib/api/safe-fetch";

const notify = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast: notify }));
vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => (error: Error) => error.message,
}));

/** Cấp cache/i18n riêng. @param props - Nội dung hook. @returns Provider của ca kiểm thử. */
function Wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}
    >
      <NextIntlClientProvider locale="vi" messages={messages}>
        {children}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Toast của mutation chung", () => {
  it("callback có thể tắt toast cho kết quả không có thay đổi, vẫn báo lần lưu tiếp theo", async () => {
    const { result } = renderHook(
      () =>
        useResourceMutation({
          mutationFn: async (count: number) => count,
          invalidate: [],
          success: (count) => (count > 0 ? `Đã lưu ${count}` : false),
        }),
      { wrapper: Wrapper },
    );
    await act(async () => {
      await result.current.mutateAsync(0);
    });
    expect(notify.success).not.toHaveBeenCalled();
    await act(async () => {
      await result.current.mutateAsync(1);
    });
    expect(notify.success).toHaveBeenCalledExactlyOnceWith("Đã lưu 1");
  });

  it("bỏ kết quả đã hủy không phát toast lỗi cho phiên đang đăng nhập", async () => {
    const { result } = renderHook(
      () =>
        useResourceMutation({
          mutationFn: async () => {
            throw createCancelledError();
          },
          invalidate: [],
        }),
      { wrapper: Wrapper },
    );
    await act(async () => {
      await expect(result.current.mutateAsync()).rejects.toMatchObject({ status: 0 });
    });
    expect(notify.error).not.toHaveBeenCalled();
    expect(notify.success).not.toHaveBeenCalled();
  });
  it("hai thao tác độc lập vẫn nhận hai kết quả, không che bằng ID hoặc debounce chung", async () => {
    const { result } = renderHook(
      () =>
        useResourceMutation({
          mutationFn: async (value: number) => value,
          invalidate: [],
          success: (value) => `Đã lưu ${value}`,
        }),
      { wrapper: Wrapper },
    );
    await act(async () => {
      await result.current.mutateAsync(1);
      await result.current.mutateAsync(2);
    });
    expect(notify.success).toHaveBeenCalledTimes(2);
    expect(notify.success).toHaveBeenNthCalledWith(1, "Đã lưu 1");
    expect(notify.success).toHaveBeenNthCalledWith(2, "Đã lưu 2");
  });

  it("một lần lưu chỉ báo thành công một lần, callback không tạo toast thứ hai", async () => {
    const saved = vi.fn();
    const { result } = renderHook(
      () =>
        useResourceMutation({
          mutationFn: async () => ({ id: "a" }),
          invalidate: [],
          onSuccess: saved,
        }),
      { wrapper: Wrapper },
    );
    await act(async () => {
      await result.current.mutateAsync();
    });
    expect(notify.success).toHaveBeenCalledTimes(1);
    expect(notify.error).not.toHaveBeenCalled();
    expect(saved).toHaveBeenCalledTimes(1);
  });

  it("thất bại chỉ báo lỗi một lần, không báo đã lưu", async () => {
    const { result } = renderHook(
      () =>
        useResourceMutation({
          mutationFn: async () => {
            throw new Error("Không lưu được");
          },
          invalidate: [],
        }),
      { wrapper: Wrapper },
    );
    await act(async () => {
      await expect(result.current.mutateAsync()).rejects.toThrow("Không lưu được");
    });
    expect(notify.error).toHaveBeenCalledExactlyOnceWith("Không lưu được");
    expect(notify.success).not.toHaveBeenCalled();
  });

  it("success:false và toastError:false giao quyền thông báo cho nơi gọi", async () => {
    const { result } = renderHook(
      () =>
        useResourceMutation({
          mutationFn: async (fail: boolean) => {
            if (fail) throw new Error("Lỗi field");
            return 1;
          },
          invalidate: [],
          success: false,
          toastError: false,
        }),
      { wrapper: Wrapper },
    );
    await act(async () => {
      await result.current.mutateAsync(false);
    });
    await act(async () => {
      await expect(result.current.mutateAsync(true)).rejects.toThrow("Lỗi field");
    });
    expect(notify.success).not.toHaveBeenCalled();
    expect(notify.error).not.toHaveBeenCalled();
  });
});
