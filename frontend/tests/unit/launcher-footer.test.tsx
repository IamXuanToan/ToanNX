// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LauncherFooter } from "@/modules/manage-app/components/launcher/launcher-footer";
import en from "@/modules/manage-app/messages/en.json";
import viMessages from "@/modules/manage-app/messages/vi.json";
import type { AuthUser } from "@/modules/system/types/auth.types";

vi.mock("@/shares/components/common/timestamp-text", () => ({
  TimestampText: ({ value }: { value: string }) => (
    <time dateTime={value}>01/12/2026 20:00:00</time>
  ),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("thời điểm đăng nhập ở màn chọn module", () => {
  it.each([
    ["vi", viMessages, "Đăng nhập gần nhất:"],
    ["en", en, "Last login:"],
  ] as const)(
    "hiển thị timestamp bằng bản dịch %s và không render hàm",
    (locale, messages, label) => {
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      const lastLogin = "2026-12-01T13:00:00Z";
      render(
        <NextIntlClientProvider
          locale={locale}
          messages={{ manageApp: messages }}
          timeZone="Asia/Ho_Chi_Minh"
        >
          <LauncherFooter user={{ lastLogin } as AuthUser} />
        </NextIntlClientProvider>,
      );
      expect(screen.getByText(label, { exact: false }).querySelector("time")?.dateTime).toBe(
        lastLogin,
      );
      expect(screen.getByText("01/12/2026 20:00:00")).toBeTruthy();
      expect(errors).not.toHaveBeenCalled();
    },
  );
});
