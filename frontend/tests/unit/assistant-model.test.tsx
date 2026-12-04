// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor, cleanup } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import common from "@/messages/vi.json";
import { useAssistantModelPanel } from "@/modules/workspace/components/assistant/hooks/use-assistant-model-panel";
import { assistantModelService } from "@/modules/workspace/services/assistant-model.service";

const initial = {
  models: [],
  syncedAt: null,
  primaryModel: "a",
  fallbackModels: ["b", "c"],
  freeOnly: true,
  timeoutSeconds: 90,
};
vi.mock("@/modules/workspace/services/assistant-model.service", () => ({
  assistantModelService: { get: vi.fn(), sync: vi.fn(), update: vi.fn() },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Cấu hình model và nháp lựa chọn", () => {
  it("giữ nháp khi đồng bộ và lưu đúng thứ tự dự phòng", async () => {
    vi.mocked(assistantModelService.get).mockResolvedValue(initial);
    vi.mocked(assistantModelService.sync).mockResolvedValue({
      ...initial,
      syncedAt: "2026-12-04T02:00:00Z",
    });
    vi.mocked(assistantModelService.update).mockResolvedValue(initial);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <NextIntlClientProvider locale="vi" messages={common}>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </NextIntlClientProvider>
    );
    const { result } = renderHook(() => useAssistantModelPanel(), { wrapper });
    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    act(() => result.current.move(1, -1));
    expect(result.current.values.fallbackModels).toEqual(["c", "b"]);
    await act(async () => {
      await result.current.sync.mutateAsync();
    });
    expect(result.current.values.fallbackModels).toEqual(["c", "b"]);
    await act(async () => {
      await result.current.save.mutateAsync(result.current.values);
    });
    expect(assistantModelService.update).toHaveBeenCalledWith({
      primaryModel: "a",
      fallbackModels: ["c", "b"],
      freeOnly: true,
      timeoutSeconds: 90,
    });
  });
});
