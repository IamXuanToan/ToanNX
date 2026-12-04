// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useLanguageSwitcher } from "@/shares/components/layout/hooks/use-language-switcher";

const getPathname = vi.hoisted(() => vi.fn(() => "/vi/ca-nhan/tai-chinh/thu-nhap/qa-id"));
vi.mock("next-intl", () => ({ useLocale: () => "en" }));
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "qa-id" }) }));
vi.mock("@/i18n/navigation", () => ({
  usePathname: () => "/portal/finance/incomes/[id]",
  getPathname,
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("chuyển locale giữa root layout", () => {
  it("giữ nguyên query lặp, hash và params khi điều hướng tài liệu sang locale mới", () => {
    const { result } = renderHook(useLanguageSwitcher);
    const assign = vi.fn();
    const realWindow = window;
    vi.stubGlobal(
      "window",
      new Proxy(realWindow, {
        get: (target, key) =>
          key === "location"
            ? {
                pathname: "/en/portal/finance/incomes/qa-id",
                origin: "http://localhost:3001",
                search: "?owner=a&owner=b&tab=history",
                hash: "#details",
                assign,
              }
            : Reflect.get(target, key, target),
      }),
    );
    act(() => result.current.changeLocale("vi"));
    expect(getPathname).toHaveBeenCalledWith({
      locale: "vi",
      href: { pathname: "/portal/finance/incomes/[id]", params: { id: "qa-id" } },
    });
    expect(assign).toHaveBeenCalledWith(
      "http://localhost:3001/vi/ca-nhan/tai-chinh/thu-nhap/qa-id?owner=a&owner=b&tab=history#details",
    );
    expect(result.current.isPending).toBe(true);
  });

  it("URL công khai không locale được giữ nguyên, chỉ đổi cookie rồi reload", () => {
    const { result } = renderHook(useLanguageSwitcher);
    const reload = vi.fn();
    const realWindow = window;
    vi.stubGlobal(
      "window",
      new Proxy(realWindow, {
        get: (target, key) =>
          key === "location" ? { pathname: "/p/QaPage", reload } : Reflect.get(target, key, target),
      }),
    );
    act(() => result.current.changeLocale("vi"));
    expect(reload).toHaveBeenCalledOnce();
    expect(getPathname).not.toHaveBeenCalled();
    expect(document.cookie).toContain("NEXT_LOCALE=vi");
  });

  it("không điều hướng với locale hiện tại hoặc giá trị không được hỗ trợ", () => {
    const { result } = renderHook(useLanguageSwitcher);
    act(() => {
      result.current.changeLocale("en");
      result.current.changeLocale("invalid");
    });
    expect(getPathname).not.toHaveBeenCalled();
    expect(result.current.isPending).toBe(false);
  });
});
