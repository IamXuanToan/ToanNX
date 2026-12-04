// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { NotificationPreferenceRow } from "@/modules/system/components/notification-preference/notification-preference-row";
import type { NotificationPreferenceItem } from "@/modules/system/types/notification.types";

vi.mock("next-intl", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next-intl")>();
  return {
    ...actual,
    useTranslations: () => Object.assign((key: string) => key, { has: () => false }),
  };
});
afterEach(cleanup);
const item: NotificationPreferenceItem = {
  event: {
    code: "workspace.test.event",
    module: "workspace",
    name: "Nhắc việc",
    description: "Đến giờ",
    kind: "technical",
    scope: "PERSONAL",
    defaultLevel: "ERROR",
    defaultChannels: ["IN_APP"],
  },
  inApp: true,
  push: false,
  email: true,
  telegramChatIds: [],
  inAppLocked: true,
};
const row = {
  eventCode: item.event.code,
  inApp: true,
  push: false,
  email: true,
  telegramChatIds: [],
};
const base = {
  item,
  row,
  channels: ["IN_APP", "PUSH", "EMAIL", "TELEGRAM"] as const,
  canUpdate: true,
  canTelegram: true,
  hasTelegramChats: true,
  telegramState: "indeterminate" as const,
};

it("kênh có nhãn bấm được, giữ khóa lỗi trong app và trạng thái Telegram một phần", () => {
  const onChange = vi.fn(),
    onTelegramChange = vi.fn();
  render(
    <NotificationPreferenceRow
      {...base}
      channels={[...base.channels]}
      onChange={onChange}
      onTelegramChange={onTelegramChange}
    />,
  );
  expect(
    (screen.getByRole("checkbox", { name: "Nhắc việc: inApp" }) as HTMLButtonElement).disabled,
  ).toBe(true);
  fireEvent.click(screen.getByText("push", { exact: true }));
  expect(onChange).toHaveBeenCalledWith({ push: true });
  expect(
    screen.getByRole("checkbox", { name: "Nhắc việc: telegram" }).getAttribute("data-state"),
  ).toBe("indeterminate");
  fireEvent.click(screen.getByText("telegram", { exact: true }));
  expect(onTelegramChange).toHaveBeenCalledWith(true);
  expect(screen.getByText("technicalLabel")).toBeTruthy();
});

it("không có quyền sửa thì khóa các kênh; thiếu Telegram thì không hiện lựa chọn", () => {
  render(
    <NotificationPreferenceRow
      {...base}
      channels={["IN_APP", "EMAIL"]}
      canUpdate={false}
      canTelegram={false}
      onChange={vi.fn()}
      onTelegramChange={vi.fn()}
    />,
  );
  expect(screen.queryByRole("checkbox", { name: "Nhắc việc: telegram" })).toBeNull();
  expect(screen.queryByRole("checkbox", { name: "Nhắc việc: push" })).toBeNull();
  for (const checkbox of screen.getAllByRole("checkbox"))
    expect((checkbox as HTMLButtonElement).disabled).toBe(true);
});
