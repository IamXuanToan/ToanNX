// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TelegramAccountCard } from "@/modules/system/components/telegram-chat/telegram-account-card";

const { state } = vi.hoisted(() => ({
  state: {
    canRead: true,
    canCreate: true,
    canUpdate: true,
    canDelete: true,
    connected: false,
    busy: false,
    expired: false,
    unlinkOpen: false,
    chat: null as { id: string; title: string; chatId: string; status: string } | null,
    pending: null as { link: string } | null,
    chats: { isPending: false, isError: false, refetch: vi.fn() },
    bot: { isPending: false, isError: false, data: { configured: true }, refetch: vi.fn() },
    start: vi.fn(),
    verify: vi.fn(),
    cancel: vi.fn(),
    setUnlinkOpen: vi.fn(),
    confirmUnlink: vi.fn(),
  },
}));
vi.mock("@/modules/system/components/telegram-chat/hooks/use-telegram-account-card", () => ({
  useTelegramAccountCard: () => state,
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a {...props}>{children}</a>
  ),
}));
beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(state, {
    canRead: true,
    connected: false,
    busy: false,
    unlinkOpen: false,
    chat: null,
    pending: null,
  });
  state.bot.data.configured = true;
});
afterEach(cleanup);

it("Telegram là một card với nút liên kết, không có danh sách nhóm hoặc gửi thử", () => {
  render(<TelegramAccountCard />);
  expect(screen.getByText("Telegram")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "connect" }));
  expect(state.start).toHaveBeenCalledWith("private");
  expect(screen.queryByText("accountTitle")).toBeNull();
  expect(screen.queryByText("addGroup")).toBeNull();
  expect(screen.queryByText("test")).toBeNull();
});

it("giữ bước Start và xác minh ngay trong card đang chờ", () => {
  state.pending = { link: "https://t.me/helper?start=proof" };
  render(<TelegramAccountCard />);
  expect(screen.getByRole("link", { name: "openTelegram" }).getAttribute("href")).toContain(
    "start=proof",
  );
  fireEvent.click(screen.getByRole("button", { name: "verify" }));
  expect(state.verify).toHaveBeenCalledOnce();
  expect(screen.queryByRole("button", { name: "connect" })).toBeNull();
});

it("hủy liên kết cần xác nhận, không xóa ngay khi bấm trên card", () => {
  state.connected = true;
  state.chat = { id: "chat", title: "Tài khoản đã xác minh", chatId: "123", status: "active" };
  const view = render(<TelegramAccountCard />);
  fireEvent.click(screen.getByRole("button", { name: "disconnect" }));
  expect(state.setUnlinkOpen).toHaveBeenCalledWith(true);
  expect(state.confirmUnlink).not.toHaveBeenCalled();
  state.unlinkOpen = true;
  view.rerender(<TelegramAccountCard />);
  fireEvent.click(screen.getByTestId("confirm-dialog-confirm"));
  expect(state.confirmUnlink).toHaveBeenCalledOnce();
});

it("không cho bắt đầu liên kết khi bot chưa cấu hình và ẩn khi thiếu quyền đọc", () => {
  state.bot.data.configured = false;
  const view = render(<TelegramAccountCard />);
  expect((screen.getByRole("button", { name: "connect" }) as HTMLButtonElement).disabled).toBe(
    true,
  );
  state.canRead = false;
  view.rerender(<TelegramAccountCard />);
  expect(screen.queryByText("Telegram")).toBeNull();
});
