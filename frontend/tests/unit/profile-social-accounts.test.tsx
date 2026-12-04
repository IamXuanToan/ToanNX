// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";

import rootMessages from "@/messages/en.json";
import { ProfileSocialAccounts } from "@/modules/system/components/current-user/profile-social-accounts";
import systemMessages from "@/modules/system/messages/en.json";
import type { UserSocialAccountSummary } from "@/modules/system/types/auth.types";
import { ApiError } from "@/shares/lib/api/api-error";

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
  Link: () => null,
}));
const account: UserSocialAccountSummary = {
  provider: "google",
  isConfigured: true,
  isEnabled: true,
  isConnected: true,
  email: "qa@example.test",
  displayName: "QA",
  avatarUrl: "",
  connectedAt: null,
};

/**
 * Dựng các thẻ với i18n thật và callback riêng cho mỗi test.
 * @param overrides - Props cần thay cho trạng thái cơ sở.
 * @returns Callback để kiểm tương tác của thẻ.
 */
function setup(overrides: Partial<Parameters<typeof ProfileSocialAccounts>[0]> = {}) {
  const props = {
    accounts: [account],
    isLoading: false,
    error: null,
    onRetry: vi.fn(),
    isUnlinking: false,
    connectingProvider: null,
    onRequestUnlink: vi.fn(),
    onLink: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  render(
    <NextIntlClientProvider locale="en" messages={{ ...rootMessages, system: systemMessages }}>
      <ProfileSocialAccounts {...props} />
    </NextIntlClientProvider>,
  );
  return props;
}
afterEach(cleanup);

describe("Thẻ OAuth hồ sơ", () => {
  it("lỗi tải hiện nút thử lại, không giả thành chưa cấu hình", () => {
    const props = setup({
      error: new ApiError({ status: 503, code: "SERVER_ERROR", message: "Unavailable" }),
      accounts: [],
    });
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.queryByText("Google")).toBeNull();
    expect(screen.queryByText(systemMessages.auth.profile.notConfigured)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: rootMessages.errors.serverError.retry }));
    expect(props.onRetry).toHaveBeenCalledOnce();
  });
  it("đang tải dùng khung chờ, không hiện trạng thái cấu hình giả", () => {
    setup({ isLoading: true, accounts: [] });
    expect(screen.getByLabelText(rootMessages.common.loadingState.label)).toBeTruthy();
    expect(screen.queryByText("Google")).toBeNull();
  });
  it("đã liên kết hiển thị email và yêu cầu xác nhận trước khi gỡ", () => {
    const props = setup();
    expect(screen.getByText(account.email)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: systemMessages.auth.profile.disconnect }));
    expect(props.onRequestUnlink).toHaveBeenCalledExactlyOnceWith("google");
    expect(props.onLink).not.toHaveBeenCalled();
  });
  it("provider bị tắt khóa liên kết, provider được bật có thể bắt đầu OAuth", () => {
    const props = setup({
      accounts: [
        { ...account, isConnected: false, isEnabled: false },
        { ...account, provider: "github", isConnected: false },
      ],
    });
    const buttons = screen.getAllByRole("button", { name: systemMessages.auth.profile.connect });
    expect(buttons[0].hasAttribute("disabled")).toBe(true);
    expect(buttons[1].hasAttribute("disabled")).toBe(false);
    fireEvent.click(buttons[1]);
    expect(props.onLink).toHaveBeenCalledExactlyOnceWith("github");
  });
  it("đang kết nối một provider khóa cả hai nút bắt đầu", () => {
    setup({
      accounts: [
        { ...account, isConnected: false },
        { ...account, provider: "github", isConnected: false },
      ],
      connectingProvider: "google",
    });
    expect(
      screen
        .getByRole("button", { name: systemMessages.auth.profile.connecting })
        .hasAttribute("disabled"),
    ).toBe(true);
    expect(
      screen
        .getByRole("button", { name: systemMessages.auth.profile.connect })
        .hasAttribute("disabled"),
    ).toBe(true);
  });
});
