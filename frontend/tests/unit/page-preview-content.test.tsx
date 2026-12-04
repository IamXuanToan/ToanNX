// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePagePreviewContent } from "../../src/modules/utilities/components/page/hooks/use-page-preview-content";
import { PAGE_PREVIEW_MESSAGE } from "../../src/modules/utilities/constants/page-preview";
import { makeAffiliate } from "../e2e/fixtures/affiliate";
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));

const originalParent = Object.getOwnPropertyDescriptor(window, "parent")!;
const parentWindow = { postMessage: vi.fn() };
beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(window, "parent", { configurable: true, value: parentWindow });
});
afterEach(() => Object.defineProperty(window, "parent", originalParent));

describe("Nhận nháp xem trước qua cửa sổ cha", () => {
  it("chỉ nhận đúng origin, cửa sổ cha và loại message", () => {
    const { result } = renderHook(() => usePagePreviewContent());
    expect(parentWindow.postMessage).toHaveBeenCalledWith(
      { type: PAGE_PREVIEW_MESSAGE.ready },
      window.location.origin,
    );
    const data = { type: PAGE_PREVIEW_MESSAGE.update, page: makeAffiliate() };
    const send = (origin: string, source: unknown, payload: unknown = data) =>
      act(() => {
        window.dispatchEvent(
          new MessageEvent("message", { origin, source: source as Window, data: payload }),
        );
      });
    send("https://example.com", parentWindow);
    send(window.location.origin, window);
    send(window.location.origin, parentWindow, { ...data, type: "other" });
    send(window.location.origin, parentWindow, {
      ...data,
      page: { title: "Sai", pageType: "INVALID", content: {} },
    });
    expect(result.current.page).toBeNull();
    send(window.location.origin, parentWindow);
    expect(result.current.page?.title).toBe(data.page.title);
    expect(result.current.page?.preview).toBe(true);
  });
  it("mở trực tiếp không lắng nghe hoặc phát yêu cầu dữ liệu", () => {
    Object.defineProperty(window, "parent", { configurable: true, value: window });
    const { result } = renderHook(() => usePagePreviewContent());
    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          origin: window.location.origin,
          source: window,
          data: { type: PAGE_PREVIEW_MESSAGE.update, page: makeAffiliate() },
        }),
      );
    });
    expect(result.current.page).toBeNull();
    expect(parentWindow.postMessage).not.toHaveBeenCalled();
  });
});
