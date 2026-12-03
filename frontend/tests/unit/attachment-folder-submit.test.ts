// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useAttachmentFolderManager } from "@/modules/system/components/attachment-folder/hooks/use-attachment-folder-manager";
import type { AttachmentFolder } from "@/modules/system/types/attachment-folder.types";

const mocks = vi.hoisted(() => ({ create: vi.fn(), update: vi.fn(), remove: vi.fn() }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => () => "QA error",
}));
vi.mock("@/modules/system/hooks/use-current-user", () => ({
  useCurrentUser: () => ({ data: { user: { id: "qa" } } }),
}));
vi.mock("@/modules/system/hooks/use-attachment-folders", () => ({
  useAttachmentFolders: () => ({ data: [] }),
}));
vi.mock("@/modules/system/hooks/use-create-attachment-folder", () => ({
  useCreateAttachmentFolder: () => ({ mutateAsync: mocks.create, isPending: false }),
}));
vi.mock("@/modules/system/hooks/use-update-attachment-folder", () => ({
  useUpdateAttachmentFolder: () => ({ mutateAsync: mocks.update, isPending: false }),
}));
vi.mock("@/modules/system/hooks/use-delete-attachment-folder", () => ({
  useDeleteAttachmentFolder: () => ({
    mutate: mocks.remove,
    mutateAsync: mocks.remove,
    isPending: false,
  }),
}));
const folder: AttachmentFolder = {
  id: "qa-folder",
  name: "QA",
  parentId: null,
  fileCount: 0,
  createdById: "qa",
  createdAt: "",
};
beforeEach(() => {
  vi.clearAllMocks();
});
afterEach(cleanup);

it.each([false, true])("gửi lặp cùng lượt chỉ tạo/sửa một request, sửa=%s", async (editing) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  mocks.create.mockReturnValue(pending);
  mocks.update.mockReturnValue(pending);
  const { result } = renderHook(() => useAttachmentFolderManager(true));
  act(() => {
    if (editing) result.current.edit(folder);
    result.current.form.setValue("name", "QA saved");
  });
  let first!: Promise<void>, second!: Promise<void>;
  await act(async () => {
    first = result.current.save();
    second = result.current.save();
    await Promise.resolve();
    await Promise.resolve();
  });
  release();
  await act(async () => {
    await Promise.all([first, second]);
  });
  expect(editing ? mocks.update : mocks.create).toHaveBeenCalledOnce();
});

it("xác nhận xóa hai lần trước render chỉ gửi một request", async () => {
  let release!: () => void;
  mocks.remove.mockReturnValue(
    new Promise<void>((resolve) => {
      release = resolve;
    }),
  );
  const { result } = renderHook(() => useAttachmentFolderManager(true));
  act(() => result.current.setPendingDelete(folder));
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

it("API lỗi giữ nháp tên và mở khóa để thử lại", async () => {
  mocks.create.mockRejectedValueOnce(new Error("QA failure")).mockResolvedValueOnce(folder);
  const { result } = renderHook(() => useAttachmentFolderManager(true));
  act(() => result.current.form.setValue("name", "QA retry"));
  await act(async () => {
    await result.current.save();
  });
  expect(result.current.form.getValues("name")).toBe("QA retry");
  await act(async () => {
    await result.current.save();
  });
  expect(mocks.create).toHaveBeenCalledTimes(2);
  expect(result.current.form.getValues("name")).toBe("");
});

it("xóa lỗi giữ lựa chọn; thử lại thành công đóng xác nhận", async () => {
  mocks.remove.mockRejectedValueOnce(new Error("QA failure")).mockResolvedValueOnce(undefined);
  const { result } = renderHook(() => useAttachmentFolderManager(true));
  act(() => result.current.setPendingDelete(folder));
  await act(async () => {
    await result.current.confirmDelete();
  });
  expect(result.current.pendingDelete?.id).toBe(folder.id);
  await act(async () => {
    await result.current.confirmDelete();
  });
  expect(result.current.pendingDelete).toBeNull();
  expect(mocks.remove).toHaveBeenCalledTimes(2);
});
