// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";

import commonVi from "@/messages/vi.json";
import utilitiesVi from "@/modules/utilities/messages/vi.json";
import { PagePathSelect } from "@/modules/utilities/components/page-path/page-path-select";

const permission = vi.hoisted(() => ({ read: true }));
vi.mock("@/modules/system/hooks/use-permission", () => ({ usePermission: () => permission.read }));
vi.mock("@/modules/utilities/hooks/use-delete-page-path", () => ({
  useDeletePagePath: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("@/modules/utilities/components/page-path/page-path-form", () => ({
  PagePathForm: () => null,
}));
vi.mock("@/shares/hooks/use-api-error-message", () => ({ useApiErrorMessage: () => String }));
afterEach(() => {
  cleanup();
  permission.read = true;
});

it("lỗi đường dẫn có retry tại ô chọn và popup, không thay lựa chọn hoặc gửi form cha", () => {
  const onRetry = vi.fn(),
    onChange = vi.fn(),
    onSubmit = vi.fn();
  render(
    <NextIntlClientProvider locale="vi" messages={{ ...commonVi, utilities: utilitiesVi }}>
      <form onSubmit={onSubmit}>
        <PagePathSelect
          id="qa-path"
          value="saved-path"
          onChange={onChange}
          paths={[]}
          canCreate
          canUpdate
          loadError
          onRetry={onRetry}
        />
      </form>
    </NextIntlClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
  fireEvent.click(screen.getByRole("button", { name: /^Quản lý ·/ }));
  const dialog = screen.getByRole("dialog");
  fireEvent.click(within(dialog).getByRole("button", { name: "Thử lại" }));
  expect(onRetry).toHaveBeenCalledTimes(2);
  expect(onChange).not.toHaveBeenCalled();
  expect(onSubmit).not.toHaveBeenCalled();
});

it("query disabled do thiếu quyền đọc không khóa ô chọn và popup ở trạng thái loading", () => {
  permission.read = false;
  render(
    <NextIntlClientProvider locale="vi" messages={{ ...commonVi, utilities: utilitiesVi }}>
      <PagePathSelect
        id="qa-path"
        value=""
        onChange={vi.fn()}
        paths={[]}
        canCreate
        canUpdate
        isLoading
      />
    </NextIntlClientProvider>,
  );
  expect(screen.getByRole("combobox").hasAttribute("disabled")).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: /^Quản lý ·/ }));
  expect(screen.queryByRole("status")).toBeNull();
});
