// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useAttachmentMoveDialog } from "@/modules/system/components/attachment/hooks/use-attachment-move-dialog";
import { attachmentFixture } from "../helpers/attachment-fixture";

const mocks = vi.hoisted(() => ({ move: vi.fn() }));
vi.mock("@/modules/system/hooks/use-attachment-folders", () => ({
  /** Dữ liệu query vẫn nằm trong cache kể cả khi enabled=false. */
  useAttachmentFolders: () => ({
    data: [{ id: "qa-folder", name: "QA", parentId: null, createdById: "owner", fileCount: 0 }],
    isPending: false,
    isError: false,
  }),
}));
vi.mock("@/modules/system/hooks/use-move-attachments", () => ({
  useMoveAttachments: () => ({ mutate: mocks.move, mutateAsync: mocks.move, isPending: false }),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("nhấp chuyển hai lần trước render chỉ gửi một lô", async () => {
  let release!: () => void;
  mocks.move.mockReturnValue(
    new Promise<void>((resolve) => {
      release = resolve;
    }),
  );
  const done = vi.fn();
  const { result } = renderHook(() => useAttachmentMoveDialog([attachmentFixture()], true, done));
  let first: unknown, second: unknown;
  act(() => {
    first = result.current.move();
    second = result.current.move();
  });
  release();
  await act(async () => {
    await Promise.all([first, second]);
  });
  expect(mocks.move).toHaveBeenCalledOnce();
  expect(done).toHaveBeenCalledOnce();
});

it("không đưa thư mục cache vào danh sách khi thiếu quyền đọc", () => {
  const { result } = renderHook(() =>
    useAttachmentMoveDialog([attachmentFixture()], false, vi.fn()),
  );
  expect(result.current.folders).toEqual([]);
});

it("quyền đọc bị thu hồi không gửi ID thư mục cũ đã chọn", async () => {
  const { result, rerender } = renderHook(
    ({ canRead }) => useAttachmentMoveDialog([attachmentFixture()], canRead, vi.fn()),
    { initialProps: { canRead: true } },
  );
  act(() => result.current.setFolderId("qa-folder"));
  rerender({ canRead: false });
  await act(async () => {
    await result.current.move();
  });
  expect(mocks.move).not.toHaveBeenCalled();
});

it("API từ chối giữ popup và cho thử lại, chỉ báo hoàn tất sau thành công", async () => {
  const done = vi.fn();
  mocks.move.mockRejectedValueOnce(new Error("QA denied")).mockResolvedValueOnce(1);
  const { result } = renderHook(() => useAttachmentMoveDialog([attachmentFixture()], true, done));
  act(() => result.current.setFolderId("qa-folder"));
  await act(async () => {
    await result.current.move();
  });
  expect(done).not.toHaveBeenCalled();
  expect(result.current.folderId).toBe("qa-folder");
  await act(async () => {
    await result.current.move();
  });
  expect(done).toHaveBeenCalledOnce();
  expect(mocks.move).toHaveBeenCalledTimes(2);
});

it("lô nhiều chủ chỉ được bỏ phân loại, không hiện thư mục của một chủ riêng", () => {
  const { result } = renderHook(() =>
    useAttachmentMoveDialog(
      [attachmentFixture(), { ...attachmentFixture("file-b"), createdById: "other" }],
      true,
      vi.fn(),
    ),
  );
  expect(result.current.folders).toEqual([]);
  expect(result.current.canMove).toBe(true);
});

it("lô rỗng không gửi yêu cầu chuyển", async () => {
  const { result } = renderHook(() => useAttachmentMoveDialog([], true, vi.fn()));
  await act(async () => {
    await result.current.move();
  });
  expect(mocks.move).not.toHaveBeenCalled();
});
