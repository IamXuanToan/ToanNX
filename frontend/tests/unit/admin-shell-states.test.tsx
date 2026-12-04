// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminShell } from "@/modules/manage-app/components/shell/admin-shell";

const state = vi.hoisted(() => ({ status: "forbidden", refetch: vi.fn(), logout: vi.fn() }));
vi.mock("@/modules/manage-app/components/shell/hooks/use-admin-shell", () => ({
  useAdminShell: () => state,
}));
vi.mock("@/modules/system/hooks/use-logout", () => ({
  useLogout: () => ({ mutate: state.logout }),
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
// Chỉ kiểm nhánh guard của shell; không khởi tạo router Next từ các layout chưa được render.
vi.mock("@/modules/manage-app/components/launcher/launcher-layout", () => ({
  LauncherLayout: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/modules/manage-app/components/shell/workspace-layout", () => ({
  WorkspaceLayout: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/shares/components/errors/forbidden-view", () => ({
  ForbiddenView: ({ action }: { action: ReactNode }) => (
    <section>
      <h1>Không có quyền</h1>
      {action}
    </section>
  ),
}));
vi.mock("@/shares/components/errors/error-state", () => ({
  ErrorState: ({ onRetry }: { onRetry: () => void }) => <button onClick={onRetry}>Thử lại</button>,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("mốc main của trạng thái khung quản trị", () => {
  it("người không có quyền vẫn có nội dung chính và thao tác đăng xuất", async () => {
    state.status = "forbidden";
    render(<AdminShell>Trang riêng tư</AdminShell>);
    expect(screen.getByRole("main").textContent).toContain("Không có quyền");
    expect(screen.queryByText("Trang riêng tư")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "logout" }));
    expect(state.logout).toHaveBeenCalledExactlyOnceWith(false);
  });
  it("lỗi tải phiên vẫn có nội dung chính và thử lại được", async () => {
    state.status = "error";
    render(<AdminShell>Trang riêng tư</AdminShell>);
    expect(screen.getByRole("main")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(state.refetch).toHaveBeenCalledOnce();
  });
});
