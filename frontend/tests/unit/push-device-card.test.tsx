// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PushDeviceCard } from "@/modules/system/components/push-device/push-device-card";
import { ApiError } from "@/shares/lib/api/api-error";

const { state, deviceQuery } = vi.hoisted(() => ({
  state: {
    supported: true,
    permission: "default",
    busy: false,
    error: null as unknown,
    enable: vi.fn(),
  },
  deviceQuery: { data: [], isLoading: false, error: null as unknown, refetch: vi.fn() },
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
  Link: () => null,
}));
vi.mock("@/modules/system/components/push-device/hooks/use-push-registration", () => ({
  usePushRegistration: () => state,
}));
vi.mock("@/modules/system/hooks/use-push-devices", () => ({
  usePushDevices: () => deviceQuery,
}));
beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(state, { supported: true, permission: "default", busy: false, error: null });
  Object.assign(deviceQuery, { data: [], isLoading: false, error: null });
});
afterEach(cleanup);

it("chưa bật: cho phép người dùng chủ động yêu cầu quyền", () => {
  render(<PushDeviceCard canCreate />);
  expect(screen.getByText("disabledBadge")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "enable" }));
  expect(state.enable).toHaveBeenCalledOnce();
});
it("chỉ có quyền đọc vẫn thấy đúng trạng thái trình duyệt, nút bật bị khóa", () => {
  render(<PushDeviceCard canCreate={false} />);
  const button = screen.getByRole("button", { name: "enable" });
  expect(button.hasAttribute("disabled")).toBe(true);
  fireEvent.click(button);
  expect(state.enable).not.toHaveBeenCalled();
  expect(screen.queryByText("unsupported")).toBeNull();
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
it("API đồng bộ lỗi có thể thử lại dù trình duyệt đã cấp quyền", () => {
  state.permission = "granted";
  state.error = new ApiError({ status: 503, code: "SERVER_ERROR", message: "Unavailable" });
  render(<PushDeviceCard canCreate />);
  expect(screen.getByRole("alert")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "retry" }));
  expect(state.enable).toHaveBeenCalledOnce();
});
it("danh sách thiết bị lỗi có nút tải lại riêng, không giả thành danh sách rỗng", () => {
  state.permission = "granted";
  deviceQuery.error = new ApiError({ status: 503, code: "SERVER_ERROR", message: "Unavailable" });
  render(<PushDeviceCard canCreate />);
  fireEvent.click(screen.getByRole("button", { name: "retry" }));
  expect(deviceQuery.refetch).toHaveBeenCalledOnce();
  expect(state.enable).not.toHaveBeenCalled();
});
