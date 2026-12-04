// @vitest-environment jsdom
import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PlatformTable } from "@/modules/finance/components/platform/platform-table";
import type { DataTableColumn } from "@/shares/components/common/data-table.types";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/i18n/navigation", () => ({ Link: () => null }));
vi.mock("@/modules/finance/hooks/use-finance-routes", () => ({
  useFinanceRoutes: () => ({ platformDetail: (id: string) => id }),
}));
vi.mock("@/modules/finance/components/platform/hooks/use-platform-table", () => ({
  usePlatformTable: () => {
    const [rulesPlatform, setRulesPlatform] = useState<{ id: string } | null>(null);
    return {
      table: { search: {}, getFilterValues: () => [] },
      query: {
        data: {
          items: [
            { id: "one", name: "Một" },
            { id: "two", name: "Hai" },
          ],
        },
      },
      rulesPlatform,
      setRulesPlatform,
    };
  },
}));
vi.mock("@/shares/components/common/data-table", () => ({
  DataTable: ({
    columns,
    rows,
  }: {
    columns: DataTableColumn<{ id: string; name: string }>[];
    rows: { id: string; name: string }[];
  }) => (
    <div>
      {rows.map((row) => (
        <div key={row.id}>{columns.find((column) => column.id === "rules")?.cell?.(row)}</div>
      ))}
    </div>
  ),
}));
vi.mock("@/modules/finance/components/platform/platform-rules-dialog", () => ({
  PlatformRulesDialog: ({
    platformId,
    triggerTestId,
    open,
    onOpenChange,
  }: {
    platformId?: string;
    triggerTestId?: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
  }) => (
    <button
      data-testid={triggerTestId ?? "unbound-rules"}
      data-platform={platformId}
      aria-pressed={open}
      onClick={() => onOpenChange(!open)}
    >
      Quy tắc {platformId}
    </button>
  ),
}));

afterEach(cleanup);
describe("Điểm mở quy tắc trên bảng nền tảng", () => {
  it("chỉ có trigger gắn ID từng dòng, mở đúng nền tảng và không có nút nháp rời", () => {
    render(<PlatformTable canCreate={false} canUpdate={false} canDelete={false} canReadRules />);
    expect(screen.queryByTestId("unbound-rules")).toBeNull();
    const one = screen.getByTestId("platform-row-rules-one");
    const two = screen.getByTestId("platform-row-rules-two");
    expect(one.getAttribute("data-platform")).toBe("one");
    expect(two.getAttribute("data-platform")).toBe("two");
    fireEvent.click(two);
    expect(two.getAttribute("aria-pressed")).toBe("true");
    expect(one.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(one);
    expect(one.getAttribute("aria-pressed")).toBe("true");
    expect(two.getAttribute("aria-pressed")).toBe("false");
  });
  it("không có quyền đọc quy tắc thì không tạo điểm mở popup", () => {
    render(<PlatformTable canCreate={false} canUpdate={false} canDelete={false} />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
