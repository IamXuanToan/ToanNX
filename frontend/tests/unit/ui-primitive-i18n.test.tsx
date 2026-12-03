// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import en from "@/messages/en.json";
import viMessages from "@/messages/vi.json";
import { Breadcrumb, BreadcrumbEllipsis } from "@/shares/components/ui/breadcrumb";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/shares/components/ui/sheet";
import { Sidebar, SidebarProvider, SidebarTrigger } from "@/shares/components/ui/sidebar";
import { DEFAULT_TIMEZONE } from "@/shares/constants/locale";

vi.mock("@/shares/hooks/use-mobile", () => ({ useIsMobile: () => true }));
afterEach(cleanup);

describe.each([
  { locale: "vi" as const, messages: viMessages },
  { locale: "en" as const, messages: en },
])("Nhãn hỗ trợ truy cập $locale", ({ locale, messages }) => {
  it("dịch breadcrumb và dấu rút gọn", () => {
    render(
      <NextIntlClientProvider locale={locale} timeZone={DEFAULT_TIMEZONE} messages={messages}>
        <Breadcrumb>
          <BreadcrumbEllipsis />
        </Breadcrumb>
      </NextIntlClientProvider>,
    );
    expect(
      screen.getByRole("navigation", { name: messages.common.accessibility.breadcrumb }),
    ).toBeTruthy();
    expect(screen.getByText(messages.common.accessibility.more)).toBeTruthy();
  });

  it("dịch tên nút đóng Sheet", () => {
    render(
      <NextIntlClientProvider locale={locale} timeZone={DEFAULT_TIMEZONE} messages={messages}>
        <Sheet defaultOpen>
          <SheetContent>
            <SheetTitle>QA</SheetTitle>
            <SheetDescription>QA</SheetDescription>
          </SheetContent>
        </Sheet>
      </NextIntlClientProvider>,
    );
    expect(screen.getByRole("button", { name: messages.common.actions.close })).toBeTruthy();
  });

  it("dịch nút mở và metadata drawer Sidebar trên mobile", () => {
    render(
      <NextIntlClientProvider locale={locale} timeZone={DEFAULT_TIMEZONE} messages={messages}>
        <SidebarProvider>
          <SidebarTrigger />
          <Sidebar>QA</Sidebar>
        </SidebarProvider>
      </NextIntlClientProvider>,
    );
    fireEvent.click(
      screen.getByRole("button", { name: messages.common.accessibility.toggleSidebar }),
    );
    expect(
      screen.getByRole("dialog", { name: messages.common.accessibility.sidebar }),
    ).toBeTruthy();
    expect(screen.getByText(messages.common.accessibility.mobileSidebar)).toBeTruthy();
  });
});
