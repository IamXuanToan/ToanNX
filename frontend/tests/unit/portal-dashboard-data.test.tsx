// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { usePortalDashboard } from "@/modules/portal/components/dashboard/hooks/use-portal-dashboard";

const spies = vi.hoisted(() => ({
  pages: vi.fn(),
  links: vi.fn(),
  stats: vi.fn(),
  donations: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  userId: "mine" as string | undefined,
}));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useFormatter: () => ({ dateTime: () => "tháng 1" }),
}));
vi.mock("sonner", () => ({ toast: { success: spies.success, error: spies.error } }));
vi.mock("@/modules/system/hooks/use-current-user", () => ({
  useCurrentUser: () => ({ data: spies.userId ? { user: { id: spies.userId } } : undefined }),
}));
vi.mock("@/modules/finance/components/dashboard/hooks/use-finance-dashboard", () => ({
  useFinanceDashboard: () => ({ year: 2026 }),
}));
vi.mock("@/modules/utilities/services/page.service", () => ({
  pageService: { list: (...args: unknown[]) => spies.pages(...args) },
}));
vi.mock("@/modules/utilities/services/short-link.service", () => ({
  shortLinkService: {
    list: (...args: unknown[]) => spies.links(...args),
    stats: (...args: unknown[]) => spies.stats(...args),
  },
}));
vi.mock("@/modules/utilities/services/donation.service", () => ({
  donationService: { stats: (...args: unknown[]) => spies.donations(...args) },
}));

/** Cấp cache riêng mỗi ca. @param props - Nội dung hook. @returns Query provider không tự thử lại lỗi. */
function Wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  spies.userId = "mine";
});

describe("Dữ liệu Tổng quan Portal", () => {
  it("tổng trang, link và click không bị giới hạn trong 5 bản ghi gần đây", async () => {
    const items = Array.from({ length: 5 }, (_, index) => ({
      id: String(index),
      owner: { id: "mine" },
      clicksCount: 1,
    }));
    spies.pages.mockResolvedValue({ items, pagination: { total: 12 } });
    spies.links.mockResolvedValue({ items, pagination: { total: 9 } });
    spies.donations.mockResolvedValue({ totalAmount: "0" });
    spies.stats.mockResolvedValue({
      total: 9,
      totalClicks: 900,
      topLinks: [{ id: "older-top-link" }],
    });
    const { result } = renderHook(
      () =>
        usePortalDashboard({
          canReadPages: true,
          canReadShortLinks: true,
          canReadDonations: true,
        }),
      { wrapper: Wrapper },
    );
    await waitFor(() => expect(result.current.pages).toHaveLength(5));
    expect(result.current.totalPages).toBe(12);
    expect(result.current.totalLinks).toBe(9);
    expect(result.current.totalClicks).toBe(900);
    expect(result.current.topLinks[0].id).toBe("older-top-link");
  });

  it.each([undefined, "mine"])(
    "không tải dữ liệu khi tài khoản/quyền chưa sẵn sàng: %s",
    (userId) => {
      spies.userId = userId;
      renderHook(
        () =>
          usePortalDashboard({
            canReadPages: !userId,
            canReadShortLinks: !userId,
            canReadDonations: !userId,
          }),
        {
          wrapper: Wrapper,
        },
      );
      expect(spies.pages).not.toHaveBeenCalled();
      expect(spies.links).not.toHaveBeenCalled();
      expect(spies.stats).not.toHaveBeenCalled();
      expect(spies.donations).not.toHaveBeenCalled();
    },
  );

  it("sao chép thất bại không báo thành công và không để rejection ra ngoài handler", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: vi.fn().mockRejectedValue(new Error("NotAllowedError")),
      },
    });
    const { result } = renderHook(() => usePortalDashboard({}), { wrapper: Wrapper });
    await act(async () => {
      await result.current.handleCopy("https://example.com");
    });
    expect(spies.success).not.toHaveBeenCalled();
    expect(spies.error).toHaveBeenCalledWith("copyFailed");
  });

  it("chỉ báo đã sao chép khi clipboard xác nhận ghi thành công", async () => {
    let resolveCopy!: () => void;
    const pending = new Promise<void>((resolve) => {
      resolveCopy = resolve;
    });
    const writeText = vi.fn().mockReturnValue(pending);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    const { result } = renderHook(() => usePortalDashboard({}), { wrapper: Wrapper });
    const copy = result.current.handleCopy("https://example.com");
    expect(spies.success).not.toHaveBeenCalled();
    resolveCopy();
    await copy;
    expect(spies.success).toHaveBeenCalledWith("copied");
    expect(spies.error).not.toHaveBeenCalled();
  });
});
