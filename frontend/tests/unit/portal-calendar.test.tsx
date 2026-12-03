// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

import { PortalCalendar } from "@/modules/workspace/components/calendar/portal-calendar";
import { usePortalCalendar } from "@/modules/workspace/components/calendar/hooks/use-portal-calendar";

const calendarSearch = vi.hoisted(() => ({ value: "month=2026-11&date=2026-11-26" }));
const toastError = vi.hoisted(() => vi.fn());

const mockCalendarGet = vi.fn().mockResolvedValue({
  timezone: "Asia/Ho_Chi_Minh",
  fromDate: "2026-10-26",
  toDate: "2026-12-06",
  events: [
    {
      id: "rem:1",
      sourceId: "rem-1",
      type: "reminder",
      date: "2026-11-26",
      time: "09:00",
      title: "Kiểm tra SSL Server",
      subtitle: "HIGH",
      status: "HIGH",
      amountVnd: null,
      isCompleted: false,
      link: "/ca-nhan/nhac-viec/rem-1",
    },
    {
      id: "sub:1",
      sourceId: "sub-1",
      type: "subscription",
      date: "2026-11-26",
      time: "",
      title: "Gia hạn VPS",
      subtitle: "Hetzner",
      status: "MONTHLY",
      amountVnd: "250000",
      isCompleted: false,
      link: "/ca-nhan/dich-vu/sub-1",
    },
    {
      id: "inc:1",
      sourceId: "inc-1",
      type: "income",
      date: "2026-11-26",
      time: "17:00",
      title: "Thu nhập đã nhận",
      subtitle: "Nhập tay",
      status: "NOT_WITHHELD",
      amountVnd: "1000",
      isCompleted: true,
      link: "/ca-nhan/tai-chinh/thu-nhap/inc-1",
    },
    {
      id: "don:1",
      sourceId: "don-1",
      type: "donation",
      date: "2026-11-26",
      time: "18:00",
      title: "Đóng góp thử",
      subtitle: "",
      status: "PAID",
      amountVnd: "1000",
      isCompleted: true,
      link: "/ca-nhan/ung-ho",
    },
  ],
});

const mockReminderUpdate = vi.fn().mockResolvedValue({});

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={typeof href === "string" ? href : "/mock"} {...props}>
      {children}
    </a>
  ),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("next-intl", () => ({
  useLocale: () => "vi",
  useTranslations: () => (key: string, params?: Record<string, unknown>) =>
    params ? `${key}:${JSON.stringify(params)}` : key,
  useFormatter: () => ({ dateTime: (d: Date) => d.toISOString().slice(0, 10) }),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(calendarSearch.value),
}));

vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => () => "calendar-error",
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: toastError } }));

vi.mock("@/modules/workspace/services/workspace-calendar.service", () => ({
  workspaceCalendarService: {
    get: (...args: unknown[]) => mockCalendarGet(...args),
  },
}));

vi.mock("@/modules/workspace/services/reminder.service", () => ({
  reminderService: {
    update: (...args: unknown[]) => mockReminderUpdate(...args),
    create: vi.fn().mockResolvedValue({ id: "rem-2" }),
  },
}));

describe("PortalCalendar", () => {
  beforeEach(() => {
    calendarSearch.value = "month=2026-11&date=2026-11-26";
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("đổi tháng đưa ngày chọn vào phạm vi dữ liệu mới và giới hạn ngày cuối tháng", async () => {
    calendarSearch.value = "month=2026-12&date=2026-12-31";
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    /** Cấp cache riêng. @param props - Nội dung hook. @returns Context truy vấn của ca kiểm thử. */
    function Wrapper({ children }: { children: ReactNode }) {
      return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    }
    const { result } = renderHook(() => usePortalCalendar(), { wrapper: Wrapper });
    act(() => result.current.nextMonth());
    expect(result.current.selectedDate).toBe("2027-01-31");
    act(() => result.current.nextMonth());
    expect(result.current.selectedDate).toBe("2027-02-28");
    expect(window.location.search).toContain("date=2027-02-28");
    act(() => result.current.prevMonth());
    expect(result.current.selectedDate).toBe("2027-01-28");
    await waitFor(() => expect(mockCalendarGet).toHaveBeenCalled());
  });

  it.each([
    ["month=2026-12&date=2025-08-14", "2026-12-14"],
    ["month=2026-12&date=2027-01-02", "2027-01-02"],
  ])(
    "ngày query phải nằm trong lưới, vẫn giữ được ô tháng liền kề: %s",
    async (search, expected) => {
      calendarSearch.value = search;
      const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      /** Cấp cache riêng. @param props - Nội dung hook. @returns Context truy vấn của ca kiểm thử. */
      function Wrapper({ children }: { children: ReactNode }) {
        return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
      }
      const { result } = renderHook(() => usePortalCalendar(), { wrapper: Wrapper });
      expect(result.current.selectedDate).toBe(expected);
      await waitFor(() => expect(mockCalendarGet).toHaveBeenCalled());
    },
  );

  it("ngày query không tồn tại phải dùng ngày dự phòng thay vì làm sập dashboard", async () => {
    calendarSearch.value = "month=2026-11&date=2026-99-99";
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    expect(() =>
      render(
        <QueryClientProvider client={client}>
          <PortalCalendar />
        </QueryClientProvider>,
      ),
    ).not.toThrow();
    expect(screen.queryByText(/2026-99-99/)).toBeNull();
    await waitFor(() => expect(mockCalendarGet).toHaveBeenCalled());
  });

  it("thu nhập đã nhận không bị gạch ngang như nhắc việc đã hoàn thành", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <PortalCalendar />
      </QueryClientProvider>,
    );
    expect((await screen.findByText("Thu nhập đã nhận")).className).not.toContain("line-through");
  });

  it("nhãn đóng góp trên ô lịch dùng cùng bản dịch tên nguồn", async () => {
    calendarSearch.value = "month=2026-11&date=2026-11-26&types=donation";
    mockCalendarGet.mockResolvedValueOnce({
      events: [
        {
          id: "don-only",
          sourceId: "don-only",
          type: "donation",
          date: "2026-11-26",
          time: "",
          title: "Đóng góp",
          amountVnd: "1000",
          isCompleted: true,
        },
      ],
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <PortalCalendar />
      </QueryClientProvider>,
    );
    expect(await screen.findByText("types.donation +1k")).toBeTruthy();
  });

  it("loại query trùng không cho phép tắt loại cuối rồi âm thầm tải mọi nguồn", async () => {
    calendarSearch.value = "month=2026-11&date=2026-11-26&types=income,income";
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <PortalCalendar />
      </QueryClientProvider>,
    );
    const incomeChip = screen.getByRole("button", { name: "types.income" });
    fireEvent.click(incomeChip);
    expect(incomeChip.getAttribute("aria-pressed")).toBe("true");
    await waitFor(() => expect(mockCalendarGet).toHaveBeenCalled());
    expect(mockCalendarGet.mock.calls.at(-1)?.[0].types).toEqual(["income"]);
  });

  it("lỗi API có nút thử lại và không được hiển thị thành không có sự kiện", async () => {
    mockCalendarGet.mockRejectedValueOnce(new Error("Offline"));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <PortalCalendar />
      </QueryClientProvider>,
    );
    const retry = await screen.findByRole("button", { name: "retry" });
    expect(screen.queryByText("noEvents")).toBeNull();
    fireEvent.click(retry);
    await screen.findAllByText("Kiểm tra SSL Server");
  });

  it("đổi trạng thái thất bại được báo lỗi và không tạo rejection không được xử lý", async () => {
    mockReminderUpdate.mockRejectedValueOnce(new Error("Offline"));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <PortalCalendar canUpdateReminder />
      </QueryClientProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "markDone" }));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith("calendar-error"));
  });

  it("hiển thị sự kiện trong ngày, đồng bộ URL replaceState khi đổi filter và đánh dấu hoàn thành reminder", async () => {
    const replaceSpy = vi.spyOn(window.history, "replaceState");
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={client}>
        <PortalCalendar canReadCalendar canCreateReminder canUpdateReminder />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getAllByText("Kiểm tra SSL Server").length).toBeGreaterThanOrEqual(2);
      expect(screen.getAllByText("Gia hạn VPS").length).toBeGreaterThanOrEqual(2);
    });

    // Tắt bộ lọc subscription -> đồng bộ ?types= lên URL
    fireEvent.click(screen.getByRole("button", { name: "types.subscription" }));
    expect(replaceSpy).toHaveBeenCalled();
    expect(replaceSpy.mock.calls.at(-1)?.[2]).toContain("types=");

    // Đánh dấu hoàn thành reminder trực tiếp
    fireEvent.click(screen.getByRole("button", { name: "markDone" }));
    await waitFor(() => {
      expect(mockReminderUpdate).toHaveBeenCalledWith("rem-1", { isCompleted: true });
    });

    // Mở FormDialog tạo nhắc việc nhanh (chứa ReminderForm đầy đủ)
    fireEvent.click(screen.getByRole("button", { name: "quickAddReminder" }));
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeTruthy();
      expect(screen.getByText("fields.title")).toBeTruthy();
    });
  });
});
