// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useAttachmentLibrary } from "@/modules/system/components/attachment/hooks/use-attachment-library";
import type { Attachment, AttachmentCapabilities } from "@/modules/system/types/attachment.types";

const mocks = vi.hoisted(() => ({ remove: vi.fn() }));
vi.mock("@/shares/hooks/use-table-state", () => ({
  pickAllowedValues: () => undefined,
  useTableState: () => ({
    filters: { page: 1 },
    extraFilters: {},
    getFilterValues: () => [],
    setFilterValues: vi.fn(),
    onPageChange: vi.fn(),
  }),
}));
vi.mock("@/modules/system/hooks/use-attachments", () => ({
  useAttachments: () => ({ data: { items: [] } }),
}));
vi.mock("@/modules/system/hooks/use-delete-attachments", () => ({
  useDeleteAttachments: () => ({
    mutate: mocks.remove,
    mutateAsync: mocks.remove,
    isPending: false,
  }),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("xác nhận xóa liên tiếp chỉ gửi một lô trước khi mutation cập nhật UI", async () => {
  let release!: () => void;
  mocks.remove.mockReturnValue(
    new Promise<void>((resolve) => {
      release = resolve;
    }),
  );
  const capabilities: AttachmentCapabilities = {
    canRead: true,
    canUpload: false,
    canDelete: true,
    canManageAll: false,
  };
  const { result } = renderHook(() => useAttachmentLibrary(capabilities));
  act(() => result.current.setPendingDelete([{ id: "qa-delete-only" } as Attachment]));
  let first: unknown, second: unknown;
  act(() => {
    first = result.current.confirmDelete();
    second = result.current.confirmDelete();
  });
  release();
  await act(async () => {
    await Promise.all([first, second]);
  });
  expect(mocks.remove).toHaveBeenCalledOnce();
});

it("xóa lỗi giữ lựa chọn và cho xác nhận lại, thành công mới đóng", async () => {
  mocks.remove.mockRejectedValueOnce(new Error("QA rejected")).mockResolvedValueOnce(1);
  const capabilities: AttachmentCapabilities = {
    canRead: true,
    canUpload: false,
    canDelete: true,
    canManageAll: false,
  };
  const { result } = renderHook(() => useAttachmentLibrary(capabilities));
  act(() => result.current.setPendingDelete([{ id: "qa-delete-only" } as Attachment]));
  await act(async () => {
    await result.current.confirmDelete();
  });
  expect(result.current.pendingDelete.map((file) => file.id)).toEqual(["qa-delete-only"]);
  await act(async () => {
    await result.current.confirmDelete();
  });
  expect(result.current.pendingDelete).toEqual([]);
  expect(mocks.remove).toHaveBeenCalledTimes(2);
});
