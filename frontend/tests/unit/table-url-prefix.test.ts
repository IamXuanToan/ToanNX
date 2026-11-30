// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useTableState } from "@/shares/hooks/use-table-state";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
beforeEach(() =>
  window.history.replaceState(
    null,
    "",
    "/?page=5&search=admin&tab=notifications&notification_page=3&notification_search=old",
  ),
);

it("bảng thông báo trong Hồ sơ không lấy hoặc ghi đè filter của trang phía sau", () => {
  const { result, rerender } = renderHook(() =>
    useTableState<"module">({ paramPrefix: "notification_", pageSize: 10, filterKeys: ["module"] }),
  );
  expect(result.current.filters.page).toBe(3);
  expect(result.current.search.value).toBe("old");
  act(() => result.current.search.onValueChange("gia hạn"));
  rerender();
  let params = new URLSearchParams(window.location.search);
  expect(params.get("search")).toBe("admin");
  expect(params.get("page")).toBe("5");
  expect(params.get("notification_search")).toBe("gia hạn");
  expect(params.has("notification_page")).toBe(false);
  act(() => result.current.setFilter("module", "workspace"));
  rerender();
  expect(result.current.extraFilters.module).toBe("workspace");
  act(() => result.current.clearFilters());
  params = new URLSearchParams(window.location.search);
  expect(params.get("search")).toBe("admin");
  expect(params.get("tab")).toBe("notifications");
  expect(params.has("notification_module")).toBe(false);
});
