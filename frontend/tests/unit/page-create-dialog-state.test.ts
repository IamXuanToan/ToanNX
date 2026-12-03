// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { usePageCreateDialog } from "@/modules/utilities/components/page/hooks/use-page-create-dialog";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  push: vi.fn(),
  toastError: vi.fn(),
  paths: [
    { id: "inactive", segment: "old", isActive: false },
    { id: "active", segment: "p", isActive: true },
  ],
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("sonner", () => ({ toast: { error: mocks.toastError } }));
vi.mock("@/modules/utilities/hooks/use-create-page", () => ({
  useCreatePage: () => ({ mutateAsync: mocks.create }),
}));
vi.mock("@/modules/utilities/hooks/use-page-path-options", () => ({
  usePagePathOptions: () => ({ data: mocks.paths }),
}));
beforeEach(() => {
  vi.clearAllMocks();
  mocks.create.mockReset();
});

it("chọn đường dẫn active đầu tiên, bỏ mục inactive đầu danh sách", () => {
  const { result } = renderHook(() => usePageCreateDialog({ onOpenChange: vi.fn() }));
  expect(result.current.effectivePathId).toBe("active");
});

it("hai lần tạo cùng lượt chỉ gọi API, callback và đóng popup một lần", async () => {
  let finish!: (value: unknown) => void;
  const job = new Promise((resolve) => {
    finish = resolve;
  });
  mocks.create.mockReturnValue(job);
  const onSuccess = vi.fn(),
    onOpenChange = vi.fn();
  const { result } = renderHook(() => usePageCreateDialog({ onOpenChange, onSuccess }));
  act(() => {
    result.current.handleTitleChange("QA page");
  });
  let first!: Promise<void>, second!: Promise<void>;
  await act(async () => {
    first = result.current.handleCreate();
    second = result.current.handleCreate();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  const calls = mocks.create.mock.calls.length;
  await act(async () => {
    finish({ id: "saved" });
    await Promise.all([first, second]);
  });
  expect(calls).toBe(1);
  expect(onSuccess).toHaveBeenCalledOnce();
  expect(onOpenChange).toHaveBeenCalledOnce();
});

it("lưu lỗi giữ nháp và đường dẫn; thử lại mới reset và điều hướng", async () => {
  mocks.create
    .mockRejectedValueOnce(new Error("QA unavailable"))
    .mockResolvedValueOnce({ id: "saved" });
  const onOpenChange = vi.fn();
  const { result } = renderHook(() => usePageCreateDialog({ onOpenChange, portalMode: true }));
  act(() => {
    result.current.handleTitleChange("QA retry");
    result.current.handleSlugChange("ToanToChill");
    result.current.setPathId("active");
  });
  await act(async () => {
    await result.current.handleCreate();
  });
  expect(result.current.title).toBe("QA retry");
  expect(result.current.slug).toBe("ToanToChill");
  expect(result.current.effectivePathId).toBe("active");
  expect(onOpenChange).not.toHaveBeenCalled();
  await act(async () => {
    await result.current.handleCreate();
  });
  expect(mocks.create).toHaveBeenCalledTimes(2);
  expect(onOpenChange).toHaveBeenCalledWith(false);
  expect(mocks.push).toHaveBeenCalledOnce();
  expect(result.current.title).toBe("");
});

it("không tạo khi chưa có tiêu đề", async () => {
  const { result } = renderHook(() => usePageCreateDialog({ onOpenChange: vi.fn() }));
  await act(async () => {
    await result.current.handleCreate();
  });
  expect(mocks.create).not.toHaveBeenCalled();
  expect(mocks.toastError).toHaveBeenCalledWith("errorTitle");
});
