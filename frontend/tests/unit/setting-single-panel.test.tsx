// @vitest-environment jsdom
import { renderHook, cleanup } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useSettingPanel } from "@/modules/system/components/setting/hooks/use-setting-panel";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
afterEach(cleanup);

it.each(["parameters", "auth", "telegram"])(
  "link %s cũ về cùng màn, giữ popup Hồ sơ và bộ lọc",
  (tab) => {
    window.history.replaceState(
      null,
      "",
      `/?tab=${tab}&profile=open&profileTab=social&category=auth&search=google`,
    );
    renderHook(() => useSettingPanel());
    const params = new URLSearchParams(window.location.search);
    expect(params.has("tab")).toBe(false);
    expect(params.get("profile")).toBe("open");
    expect(params.get("profileTab")).toBe("social");
    expect(params.get("category")).toBe("auth");
    expect(params.get("search")).toBe("google");
  },
);
