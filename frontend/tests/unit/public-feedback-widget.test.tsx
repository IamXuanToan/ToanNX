// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PublicFeedbackWidget } from "@/modules/utilities/components/feedback/public-feedback-widget";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/modules/system/hooks/use-public-settings", () => ({
  usePublicSettings: () => ({ data: { settings: {} } }),
}));
vi.mock("@/modules/utilities/hooks/use-submit-public-feedback", () => ({
  useSubmitPublicFeedback: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal("PointerEvent", MouseEvent);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Nút góp ý công khai", () => {
  it("giữ nguyên Button trong gesture, kéo không mở nhầm form, click bàn phím vẫn mở", () => {
    render(<PublicFeedbackWidget targetType="SHORT_LINK" slug="demo" />);
    const button = screen.getByRole("button", { name: "title" });
    fireEvent.pointerDown(button, { clientX: 950, clientY: 700, button: 0 });
    fireEvent.pointerMove(button, { clientX: 300, clientY: 400 });
    expect(screen.getByRole("button", { name: "title" })).toBe(button);
    expect(button.style.left).not.toBe("");
    fireEvent.pointerUp(button, { clientX: 300, clientY: 400 });
    fireEvent.click(button, { detail: 1 });
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(button, { detail: 0 });
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("hủy pointer không làm mất nút hoặc mở form", () => {
    render(<PublicFeedbackWidget targetType="SHORT_LINK" slug="demo" />);
    const button = screen.getByRole("button", { name: "title" });
    fireEvent.pointerDown(button, { clientX: 950, clientY: 700, button: 0 });
    fireEvent.pointerMove(button, { clientX: 300, clientY: 400 });
    fireEvent.pointerCancel(button);
    expect(screen.getByRole("button", { name: "title" })).toBe(button);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(Number.parseInt(button.style.left)).toBeGreaterThanOrEqual(16);
  });
});
