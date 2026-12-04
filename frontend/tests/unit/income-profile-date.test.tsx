// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { IncomeProfile } from "@/modules/finance/components/income/income-profile";
import en from "@/modules/finance/messages/en.json";
import viMessages from "@/modules/finance/messages/vi.json";
import { DEFAULT_TIMEZONE } from "@/shares/constants/locale";

vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({}), Link: () => null }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock("@/modules/finance/hooks/use-income", () => ({
  useIncome: () => ({ data: { receivedDate: "2026-12-22" }, isPending: false, isError: false }),
}));
vi.mock("@/modules/finance/hooks/use-finance-routes", () => ({
  useFinanceRoutes: () => ({ incomes: "/portal/finance/incomes" }),
}));
vi.mock("@/modules/finance/hooks/use-recalculate-income-tax", () => ({
  useRecalculateIncomeTax: () => ({ mutate: vi.fn() }),
}));
vi.mock("@/modules/finance/hooks/use-refresh-income-rate", () => ({
  useRefreshIncomeRate: () => ({ mutate: vi.fn() }),
}));
vi.mock("@/modules/finance/components/income/income-form", () => ({ IncomeForm: () => null }));
vi.mock("@/shares/components/common/form-page", () => ({
  FormPage: ({ title }: { title: ReactNode }) => <h1>{title}</h1>,
}));
afterEach(cleanup);

describe.each([
  { locale: "vi" as const, messages: viMessages, heading: "Thu nhập ngày 22/12/2026" },
  { locale: "en" as const, messages: en, heading: "Income on 22/12/2026" },
])("Ngày trên tiêu đề thu nhập $locale", ({ locale, messages, heading }) => {
  it("dùng ngày dd/MM/yyyy theo chuẩn hệ thống", () => {
    render(
      <NextIntlClientProvider
        locale={locale}
        timeZone={DEFAULT_TIMEZONE}
        messages={{ finance: messages }}
      >
        <IncomeProfile id="income-id" canUpdate={false} />
      </NextIntlClientProvider>,
    );
    expect(screen.getByRole("heading", { name: heading })).toBeTruthy();
  });
});
