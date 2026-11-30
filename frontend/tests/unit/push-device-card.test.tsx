// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PushDeviceCard } from "@/modules/system/components/push-device/push-device-card";

const { state } = vi.hoisted(() => ({
  state: { supported: true, permission: "default", busy: false, enable: vi.fn() },
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/modules/system/components/push-device/hooks/use-push-registration", () => ({
  usePushRegistration: () => state,
}));
vi.mock("@/modules/system/hooks/use-push-devices", () => ({
  usePushDevices: () => ({ data: [] }),
}));
beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(state, { supported: true, permission: "default", busy: false });
});
afterEach(cleanup);

it("chưa bật: cho phép người dùng chủ động yêu cầu quyền", () => {
  render(<PushDeviceCard canCreate />);
  expect(screen.getByText("disabledBadge")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "enable" }));
  expect(state.enable).toHaveBeenCalledOnce();
});
it("bị chặn: hiện hướng dẫn và không có nút bật vô tác dụng", () => {
  state.permission = "denied";
  render(<PushDeviceCard canCreate />);
  expect(screen.getByText("blockedBadge")).toBeTruthy();
  expect(screen.getByText("denied")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "enable" })).toBeNull();
});
it("đã bật hoặc không hỗ trợ: không yêu cầu quyền thêm", () => {
  state.permission = "granted";
  const view = render(<PushDeviceCard canCreate />);
  expect(screen.getByText("enabledBadge")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "enable" })).toBeNull();
  state.permission = "unsupported";
  state.supported = false;
  view.rerender(<PushDeviceCard canCreate />);
  expect(screen.getByText("unsupported")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "enable" })).toBeNull();
});
