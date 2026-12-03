// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import type { ComponentProps, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import rootMessages from "@/messages/en.json";
import { NovelCatalog } from "@/modules/novel/components/novel/novel-catalog";
import { useNovelCatalog } from "@/modules/novel/components/novel/hooks/use-novel-catalog";
import novelMessages from "@/modules/novel/messages/en.json";
import { NovelListView } from "@/modules/novel/views/novel/novel-list-view";
import { usePermission } from "@/modules/system/hooks/use-permission";
import { CLIENT_ERROR_CODES } from "@/shares/constants/client-error-codes";
import { ApiError } from "@/shares/lib/api/api-error";

vi.mock("@/modules/novel/components/novel/hooks/use-novel-catalog", () => ({
  useNovelCatalog: vi.fn(),
}));
vi.mock("@/modules/system/hooks/use-permission", () => ({ usePermission: vi.fn() }));
vi.mock("@/modules/novel/components/novel/novel-guard", () => ({
  NovelGuard: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("@/i18n/navigation", () => ({
  Link: (props: ComponentProps<"a">) => <a {...props} />,
  useRouter: () => ({ back: vi.fn(), push: vi.fn() }),
}));

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(usePermission).mockReturnValue(true);
  vi.mocked(useNovelCatalog).mockReturnValue({
    novels: [],
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    pagination: { page: 1, pageSize: 50, total: 60, totalPages: 2 },
    onPageChange: vi.fn(),
    onPageSizeChange: vi.fn(),
    search: "",
    setSearch: vi.fn(),
    status: "ALL",
    setStatus: vi.fn(),
    historyMap: new Map<string, number>(),
  });
});

/**
 * Dựng giao diện với message thật để kiểm lỗi, phân trang và nhãn điều khiển.
 * @param children - Component cần kiểm trong ngữ cảnh tiếng Anh.
 */
function renderCatalog(children: ReactNode = <NovelCatalog />) {
  render(
    <NextIntlClientProvider locale="en" messages={{ ...rootMessages, novel: novelMessages }}>
      {children}
    </NextIntlClientProvider>,
  );
}

describe("Kho Truyện", () => {
  it("lỗi API hiện thông báo và nút thử lại, không biến thành danh sách trống", async () => {
    const state = vi.mocked(useNovelCatalog).getMockImplementation()!();
    const retry = vi.fn();
    vi.mocked(useNovelCatalog).mockReturnValue({
      ...state,
      isError: true,
      error: new ApiError({
        status: 200,
        code: CLIENT_ERROR_CODES.invalidResponse,
        message: "Invalid response",
      }),
      refetch: retry,
    });
    renderCatalog();
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.queryByText(novelMessages.catalog.emptyNovels)).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: rootMessages.errors.generic.retry }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it("danh sách rỗng thật vẫn hiện empty state", () => {
    renderCatalog();
    expect(screen.getByText(novelMessages.catalog.emptyNovels)).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("gõ tìm kiếm chưa gửi filter, Enter mới áp dụng", async () => {
    const state = vi.mocked(useNovelCatalog).getMockImplementation()!();
    renderCatalog();
    const input = screen.getByPlaceholderText(novelMessages.catalog.searchPlaceholder);
    await userEvent.type(input, "UI2");
    expect(state.setSearch).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Enter" });
    expect(state.setSearch).toHaveBeenCalledWith("UI2");
  });

  it("bấm trang tiếp chuyển đúng trang và không bị giới hạn ở 50 truyện đầu", async () => {
    const state = vi.mocked(useNovelCatalog).getMockImplementation()!();
    renderCatalog();
    await userEvent.click(
      screen.getByRole("button", { name: rootMessages.common.pagination.next }),
    );
    expect(state.onPageChange).toHaveBeenCalledWith(2);
  });

  it("cờ Novel không thay thế quyền IAM read của trang", () => {
    vi.mocked(usePermission).mockReturnValue(false);
    renderCatalog(<NovelListView />);
    expect(screen.getByText(rootMessages.errors.forbidden.title)).toBeTruthy();
    expect(useNovelCatalog).not.toHaveBeenCalled();
  });
});
