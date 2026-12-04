// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import commonEn from "@/messages/en.json";
import commonVi from "@/messages/vi.json";
import { ShortLinkLandingCard } from "@/modules/utilities/components/short-link/short-link-landing-card";
import utilitiesEn from "@/modules/utilities/messages/en.json";
import utilitiesVi from "@/modules/utilities/messages/vi.json";

let unavailable: "not-found" | "expired" | "busy" = "not-found";
vi.mock("@/modules/utilities/components/short-link/hooks/use-short-link-landing", () => ({
  useShortLinkLanding: () => ({ isLoading: false, unavailable }),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

afterEach(cleanup);

describe.each([
  ["vi", commonVi, utilitiesVi],
  ["en", commonEn, utilitiesEn],
] as const)("trạng thái link không khả dụng bằng %s", (locale, common, utilities) => {
  it.each(["not-found", "expired", "busy"] as const)("hiển thị đúng lý do %s", (reason) => {
    unavailable = reason;
    render(
      <NextIntlClientProvider locale={locale} messages={{ ...common, utilities }}>
        <ShortLinkLandingCard slug="qa-unavailable" />
      </NextIntlClientProvider>,
    );
    expect(
      screen.getByRole("heading", { name: utilities.shortLinks.unavailable[reason].title }),
    ).toBeTruthy();
    expect(screen.getByText(utilities.shortLinks.unavailable[reason].description)).toBeTruthy();
  });
});
