// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { FormEvent } from "react";
import { useAttachmentEditDialog } from "@/modules/system/components/attachment/hooks/use-attachment-edit-dialog";
import { useAttachmentDetailDialog } from "@/modules/system/components/attachment/hooks/use-attachment-detail-dialog";
import { attachmentFixture } from "../helpers/attachment-fixture";

const mocks = vi.hoisted(() => ({ update: vi.fn(), visibility: vi.fn(), error: vi.fn() }));
vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => "vi",
}));
vi.mock("@/i18n/navigation", () => ({ getPathname: () => "/tep/file-a" }));
vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => () => "QA rejected",
}));
vi.mock("sonner", () => ({ toast: { error: mocks.error } }));
vi.mock("@/modules/system/hooks/use-update-attachment", () => ({
  useUpdateAttachment: () => ({ mutateAsync: mocks.update, isPending: false }),
}));
vi.mock("@/modules/system/hooks/use-set-attachment-visibility", () => ({
  useSetAttachmentVisibility: () => ({ mutateAsync: mocks.visibility, isPending: false }),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("dialog sửa riêng khóa hai submit và chặn sự kiện lan về form cha", async () => {
  const file = attachmentFixture(),
    close = vi.fn(),
    saved = vi.fn();
  mocks.update.mockResolvedValue(file);
  const { result } = renderHook(() => useAttachmentEditDialog(file, close, saved));
  const preventDefault = vi.fn(),
    stopPropagation = vi.fn(),
    event = { preventDefault, stopPropagation } as unknown as FormEvent;
  await act(async () => {
    await Promise.all([result.current.handleSubmit(event), result.current.handleSubmit(event)]);
  });
  expect(mocks.update).toHaveBeenCalledOnce();
  expect(close).toHaveBeenCalledOnce();
  expect(saved).toHaveBeenCalledOnce();
  expect(stopPropagation).toHaveBeenCalledTimes(2);
});

it("inline sửa khóa hai submit và chỉ cập nhật callback một lần", async () => {
  const file = attachmentFixture(),
    updated = vi.fn();
  mocks.update.mockResolvedValue(file);
  const { result } = renderHook(() => useAttachmentDetailDialog({ file, onUpdated: updated }));
  const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() } as unknown as FormEvent;
  await act(async () => {
    await Promise.all([result.current.handleSaveEdit(event), result.current.handleSaveEdit(event)]);
  });
  expect(mocks.update).toHaveBeenCalledOnce();
  expect(updated).toHaveBeenCalledOnce();
});

it("inline sửa hiển thị lỗi API thay vì nuốt lỗi, giữ chế độ sửa", async () => {
  const file = attachmentFixture();
  mocks.update.mockRejectedValue(new Error("QA failure"));
  const { result } = renderHook(() => useAttachmentDetailDialog({ file }));
  act(() => result.current.handleStartEdit());
  await act(async () => {
    await result.current.handleSaveEdit({
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
    } as unknown as FormEvent);
  });
  expect(result.current.isEditing).toBe(true);
  expect(mocks.error).toHaveBeenCalledWith("QA rejected");
});

it("đổi công khai/riêng tư hai lần cùng lượt chỉ gửi một request", async () => {
  const file = attachmentFixture(),
    updated = vi.fn();
  mocks.visibility.mockResolvedValue({ ...file, visibility: "public" });
  const { result } = renderHook(() => useAttachmentDetailDialog({ file, onUpdated: updated }));
  act(() => result.current.setPendingVisibility("public"));
  await act(async () => {
    await Promise.all([result.current.confirmVisibility(), result.current.confirmVisibility()]);
  });
  expect(mocks.visibility).toHaveBeenCalledOnce();
  expect(updated).toHaveBeenCalledOnce();
});

it("clipboard bị từ chối không báo đã sao chép và có phản hồi lỗi", async () => {
  vi.useFakeTimers();
  const rejected = Promise.reject(new Error("QA clipboard denied"));
  void rejected.catch(() => undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn().mockReturnValue(rejected) },
  });
  const { result } = renderHook(() => useAttachmentDetailDialog({ file: attachmentFixture() }));
  await act(async () => {
    await result.current.handleCopyUrl();
  });
  expect(result.current.copiedUrl).toBe(false);
  expect(mocks.error).toHaveBeenCalled();
});
