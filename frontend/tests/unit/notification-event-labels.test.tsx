// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";

import { NotificationPreferenceRow } from "@/modules/system/components/notification-preference/notification-preference-row";
import type { NotificationPreferenceItem } from "@/modules/system/types/notification.types";
import systemVi from "@/modules/system/messages/vi.json";
import systemEn from "@/modules/system/messages/en.json";
import financeVi from "@/modules/finance/messages/vi.json";
import financeEn from "@/modules/finance/messages/en.json";

afterEach(cleanup);

it.each([
  ["en", systemEn, financeEn, "Income received", "In app"],
  ["vi", systemVi, financeVi, "Có tiền vào", "Trong app"],
] as const)(
  "dịch tên, mô tả và aria của sự kiện trong locale %s",
  (locale, system, finance, name, channel) => {
    const item: NotificationPreferenceItem = {
      event: {
        code: "finance.income.received",
        module: "finance",
        name: "Nhãn server",
        description: "Mô tả server",
        scope: "PERSONAL",
        defaultLevel: "INFO",
        defaultChannels: ["IN_APP"],
        kind: "business",
      },
      inApp: true,
      push: false,
      email: false,
      telegramChatIds: [],
      inAppLocked: false,
    };
    render(
      <NextIntlClientProvider locale={locale} messages={{ system, finance }}>
        <NotificationPreferenceRow
          item={item}
          row={{
            eventCode: item.event.code,
            inApp: true,
            push: false,
            email: false,
            telegramChatIds: [],
          }}
          channels={["IN_APP"]}
          canUpdate
          canTelegram={false}
          hasTelegramChats={false}
          telegramState={false}
          onChange={vi.fn()}
          onTelegramChange={vi.fn()}
        />
      </NextIntlClientProvider>,
    );
    expect(screen.getByText(name)).toBeTruthy();
    expect(screen.getByText(finance.notificationEvents.income.received.description)).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: `${name}: ${channel}` })).toBeTruthy();
    expect(screen.queryByText("Nhãn server")).toBeNull();
    expect(screen.queryByText("Mô tả server")).toBeNull();
  },
);
