// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useNotificationPreferenceMatrix } from "@/modules/system/components/notification-preference/hooks/use-notification-preference-matrix";

const { mutate, items } = vi.hoisted(() => ({
  mutate: vi.fn(),
  items: Array.from({ length: 26 }, (_, index) => ({
    event: {
      code: `workspace.event.${index}`,
      name: `Sự kiện ${index}`,
      description: "Nhắc việc",
      module: index < 20 ? "workspace" : "system",
      kind: index === 25 ? "technical" : "business",
    },
    inApp: true,
    push: false,
    email: false,
    telegramChatIds: [],
  })),
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
vi.mock("@/modules/system/hooks/use-notification-preferences", () => ({
  useNotificationPreferences: () => ({ data: { items, channels: ["IN_APP", "EMAIL"] } }),
}));
vi.mock("@/modules/system/hooks/use-save-notification-preferences", () => ({
  useSaveNotificationPreferences: () => ({ mutate, isPending: false }),
}));
vi.mock("@/modules/system/hooks/use-telegram-chats", () => ({
  useTelegramChats: () => ({ data: [] }),
}));
beforeEach(() => {
  window.history.replaceState(
    null,
    "",
    "/?search=admin&notification_search=missing&notification_kind=business&notification_page=9",
  );
  vi.clearAllMocks();
});

it("hiển thị mọi sự kiện theo cụm, giữ cả kỹ thuật và lưu nháp toàn bộ cụm", () => {
  const { result, rerender } = renderHook(() => useNotificationPreferenceMatrix(false));
  expect(result.current.items).toHaveLength(26);
  expect(result.current.groups.map((group) => [group.module, group.items.length])).toEqual([
    ["workspace", 20],
    ["system", 6],
  ]);
  act(() => result.current.update(items[0].event.code, { push: true }));
  rerender();
  act(() => result.current.update(items[25].event.code, { email: true }));
  rerender();
  expect(result.current.groups[1].items.at(-1)?.event.kind).toBe("technical");
  act(() => result.current.save());
  expect(mutate.mock.calls[0][0]).toHaveLength(26);
  expect(mutate.mock.calls[0][0][0].push).toBe(true);
  expect(mutate.mock.calls[0][0][25].email).toBe(true);
  expect(new URLSearchParams(window.location.search).get("search")).toBe("admin");
});
