// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PublicFeedbackWidget } from "@/modules/utilities/components/feedback/public-feedback-widget";
import { FEEDBACK_POPUP_SIZE_KEY } from "@/modules/utilities/constants/feedback-widget";

const mock = vi.hoisted(() => ({ settings: {} as Record<string, unknown>, mutateAsync: vi.fn() }));

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/modules/system/hooks/use-public-settings", () => ({
  usePublicSettings: () => ({ data: { settings: mock.settings } }),
}));
vi.mock("@/modules/utilities/hooks/use-submit-public-feedback", () => ({
  useSubmitPublicFeedback: () => ({ mutateAsync: mock.mutateAsync, isPending: false }),
}));

beforeEach(() => {
  window.localStorage.clear();
  vi.stubGlobal("PointerEvent", MouseEvent);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  mock.settings = {};
  mock.mutateAsync.mockReset().mockResolvedValue({});
  Object.defineProperty(window, "innerWidth", { value: 1280, configurable: true });
  Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Nút góp ý công khai", () => {
  it("dùng cỡ nút từ cấu hình công khai và popup ghi nhớ cỡ đã kéo", () => {
    mock.settings = { public_feedback_launcher_size: "lg" };
    const first = render(<PublicFeedbackWidget targetType="PAGE" targetId="page-1" />);
    const button = screen.getByTestId("feedback-floating-trigger");
    expect(button.style.width).toBe("60px");
    fireEvent.click(button);
    const handle = screen.getByTestId("feedback-resize-horizontal");
    fireEvent.pointerDown(handle, { clientX: 800, clientY: 300, button: 0 });
    fireEvent.pointerMove(handle, { clientX: 700, clientY: 300 });
    fireEvent.pointerUp(handle, { clientX: 700, clientY: 300 });
    expect(screen.getByTestId("feedback-popup-panel").style.width).toBe("520px");
    expect(JSON.parse(localStorage.getItem(FEEDBACK_POPUP_SIZE_KEY) || "{}").width).toBe(520);
    first.unmount();
    render(<PublicFeedbackWidget targetType="PAGE" targetId="page-1" />);
    fireEvent.click(screen.getByTestId("feedback-floating-trigger"));
    expect(screen.getByTestId("feedback-popup-panel").style.width).toBe("520px");
    fireEvent.click(screen.getByTestId("feedback-reset-size-btn"));
    expect(screen.getByTestId("feedback-popup-panel").style.width).toBe("420px");
  });

  it("giữ nháp khi gửi lỗi, gửi lại đúng dữ liệu và hiển thị trạng thái thành công", async () => {
    mock.mutateAsync.mockRejectedValueOnce(new Error("network"));
    render(<PublicFeedbackWidget targetType="SHORT_LINK" slug="demo" targetTitle="Trang thử" />);
    fireEvent.click(screen.getByTestId("feedback-floating-trigger"));
    const message = screen.getByRole("textbox", { name: "messageLabel" });
    fireEvent.change(message, { target: { value: "Link sản phẩm thứ hai không mở được" } });
    fireEvent.click(screen.getByRole("button", { name: "submit" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("submitFailed"));
    expect((message as HTMLTextAreaElement).value).toBe("Link sản phẩm thứ hai không mở được");
    fireEvent.click(screen.getByRole("button", { name: "submit" }));
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("thankTitle"));
    expect(mock.mutateAsync).toHaveBeenLastCalledWith(
      expect.objectContaining({
        slug: "demo",
        message: "Link sản phẩm thứ hai không mở được",
        targetType: "SHORT_LINK",
      }),
    );
  });

  it("popup không vượt viewport 375px và Escape trả focus về nút mở", async () => {
    Object.defineProperty(window, "innerWidth", { value: 375, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 667, configurable: true });
    localStorage.setItem(FEEDBACK_POPUP_SIZE_KEY, JSON.stringify({ width: 1800, height: 1200 }));
    render(<PublicFeedbackWidget targetType="SHORT_LINK" slug="demo" />);
    const button = screen.getByTestId("feedback-floating-trigger");
    fireEvent.click(button);
    const panel = screen.getByTestId("feedback-popup-panel");
    expect(Number.parseFloat(panel.style.width)).toBeLessThanOrEqual(343);
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(button));
  });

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
