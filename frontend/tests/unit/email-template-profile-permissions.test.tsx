// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import common from "@/messages/vi.json";
import { EmailTemplateProfile } from "@/modules/system/components/email-template/email-template-profile";
import { DEFAULT_TIMEZONE } from "@/shares/constants/locale";

const mocks = vi.hoisted(() => ({
  search: "",
  template: { id: "template-id", name: "Mẫu dùng chung", scope: "SYSTEM", owner: null },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/portal/email-templates/template-id",
  useSearchParams: () => new URLSearchParams(mocks.search),
}));
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  Link: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));
vi.mock("@/modules/system/hooks/use-current-user", () => ({
  useCurrentUser: () => ({ data: { user: { id: "actor" } } }),
}));
vi.mock("@/modules/system/hooks/use-email-template", () => ({
  useEmailTemplate: () => ({ data: mocks.template, isPending: false, isError: false }),
}));
vi.mock("@/modules/system/components/email-template/email-template-form", () => ({
  EmailTemplateForm: ({ canEdit }: { canEdit: boolean }) => (
    <div data-testid="email-form" data-can-edit={String(canEdit)} />
  ),
}));
beforeAll(() => {
  globalThis.IntersectionObserver = class {
    observe() {}
    disconnect() {}
    unobserve() {}
  } as unknown as typeof IntersectionObserver;
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
    unobserve() {}
  } as unknown as typeof ResizeObserver;
});
beforeEach(() => {
  mocks.search = "";
});
afterEach(cleanup);

/** Dựng profile bằng FormPage/Provider thật để kiểm nút Sửa chung. @param canManageAll - Quyền quản trị. @param isEditing - Trạng thái URL. @returns Cây render. */
function renderProfile(canManageAll: boolean, isEditing = false) {
  return render(
    <NextIntlClientProvider locale="vi" timeZone={DEFAULT_TIMEZONE} messages={common}>
      <EmailTemplateProfile
        id="template-id"
        canUpdate
        isEditing={isEditing}
        canManageAll={canManageAll}
      />
    </NextIntlClientProvider>,
  );
}

describe("Nút sửa mẫu email theo phạm vi bản ghi", () => {
  it("Admin chỉ có đúng một nút Sửa ở header", () => {
    renderProfile(true);
    expect(screen.getAllByRole("button", { name: /^Sửa$/ })).toHaveLength(1);
  });

  it("không hiện nút Sửa cho mẫu SYSTEM dùng chung khi thiếu manage_all", () => {
    renderProfile(false);
    expect(screen.queryByRole("button", { name: /^Sửa$/ })).toBeNull();
    expect(screen.getByTestId("email-form").getAttribute("data-can-edit")).toBe("false");
  });

  it("ép mode=edit vẫn giữ mẫu SYSTEM ở chế độ chỉ đọc", () => {
    mocks.search = "mode=edit";
    renderProfile(false, true);
    expect(screen.getByTestId("email-form").getAttribute("data-can-edit")).toBe("false");
  });
});
