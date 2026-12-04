// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SYSTEM_ROUTES } from "@/modules/system/constants/routes";
import { useLogout } from "@/modules/system/hooks/use-logout";
import messages from "@/modules/system/messages/en.json";
import { authService } from "@/modules/system/services/auth.service";
import { useAuthStore } from "@/store/auth-store";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  dismiss: vi.fn(),
}));

vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ replace: mocks.replace }) }));
vi.mock("sonner", () => ({
  toast: { success: mocks.success, error: mocks.error, dismiss: mocks.dismiss },
}));
vi.mock("@/modules/system/lib/unregister-push-device", () => ({
  unregisterPushDevice: vi.fn().mockResolvedValue(undefined),
}));

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.getState().resetSession();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/**
 * Dựng mutation đăng xuất cùng cache và message thực để kiểm kết quả hiển thị.
 * @returns Hook và QueryClient chứa dữ liệu riêng tư giả lập trước đăng xuất.
 */
function renderLogout() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  client.setQueryData(["private-records"], [{ id: "test-only" }]);
  /**
   * Cấp context cho mutation đăng xuất.
   * @param props - Nội dung hook cần bọc bởi QueryClient và i18n.
   * @returns Provider dùng message tiếng Anh thật của module System.
   */
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>
        <NextIntlClientProvider locale="en" messages={{ system: messages }}>
          {children}
        </NextIntlClientProvider>
      </QueryClientProvider>
    );
  }
  return { client, ...renderHook(useLogout, { wrapper: Wrapper }) };
}

describe("Thông báo kết quả đăng xuất", () => {
  it.each([false, true])("API lỗi khi all=%s không được báo đăng xuất thành công", async (all) => {
    const failure = new Error("Không kết nối được máy chủ kiểm thử");
    vi.spyOn(authService, all ? "logoutAll" : "logout").mockRejectedValue(failure);
    const { result, client } = renderLogout();
    await act(async () => {
      await expect(result.current.mutateAsync(all)).rejects.toBe(failure);
    });
    expect(client.getQueryData(["private-records"])).toBeUndefined();
    expect(mocks.success).not.toHaveBeenCalled();
    expect(mocks.error).toHaveBeenCalledOnce();
    expect(mocks.replace).toHaveBeenCalledWith(SYSTEM_ROUTES.login);
  });

  it("API thành công vẫn báo đúng một lần và xóa cache riêng tư", async () => {
    vi.spyOn(authService, "logout").mockResolvedValue(undefined);
    const { result, client } = renderLogout();
    await act(async () => result.current.mutateAsync(false));
    expect(client.getQueryData(["private-records"])).toBeUndefined();
    expect(mocks.success).toHaveBeenCalledOnce();
    expect(mocks.error).not.toHaveBeenCalled();
    expect(mocks.replace).toHaveBeenCalledWith(SYSTEM_ROUTES.login);
  });
});
