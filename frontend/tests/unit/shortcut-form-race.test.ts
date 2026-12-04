// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { usePlatformRulesDialog } from "@/modules/finance/components/platform/hooks/use-platform-rules-dialog";
import { usePagePathForm } from "@/modules/utilities/components/page-path/hooks/use-page-path-form";

const mocks = vi.hoisted(() => ({ saveRule: vi.fn(), createPath: vi.fn(), updatePath: vi.fn() }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => (error: Error) => error.message,
}));
vi.mock("@/modules/finance/hooks/use-classification-rule-options", () => ({
  useClassificationRuleOptions: () => ({ data: [], isPending: false, isError: false }),
}));
vi.mock("@/modules/finance/hooks/use-save-classification-rule", () => ({
  useSaveClassificationRule: () => ({ mutateAsync: mocks.saveRule }),
}));
vi.mock("@/modules/finance/hooks/use-delete-classification-rule", () => ({
  useDeleteClassificationRule: () => ({ mutateAsync: vi.fn() }),
}));
vi.mock("@/modules/utilities/hooks/use-create-page-path", () => ({
  useCreatePagePath: () => ({ mutateAsync: mocks.createPath }),
}));
vi.mock("@/modules/utilities/hooks/use-update-page-path", () => ({
  useUpdatePagePath: () => ({ mutateAsync: mocks.updatePath }),
}));
beforeEach(() => vi.clearAllMocks());

it("hai submit quy tắc trước khi API xong chỉ tạo một bản ghi", async () => {
  let finish!: () => void;
  mocks.saveRule.mockReturnValue(
    new Promise<void>((resolve) => {
      finish = resolve;
    }),
  );
  const { result } = renderHook(() =>
    usePlatformRulesDialog({ open: true, platformId: "platform" }),
  );
  act(() => {
    result.current.form.setValue("name", "QA rule");
    result.current.form.setValue("pattern", "QA");
  });
  let first!: Promise<void>, second!: Promise<void>;
  await act(async () => {
    first = result.current.onSubmit();
    second = result.current.onSubmit();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  const calls = mocks.saveRule.mock.calls.length;
  await act(async () => {
    finish();
    await Promise.all([first, second]);
  });
  expect(calls).toBe(1);
});

it("hai submit đường dẫn trước khi API xong chỉ lưu/chọn một lần", async () => {
  let finish!: (value: unknown) => void;
  mocks.createPath.mockReturnValue(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  const onSaved = vi.fn();
  const { result } = renderHook(() => usePagePathForm({ onSaved }));
  act(() => {
    result.current.form.setValue("name", "QA path");
    result.current.form.setValue("segment", "qa-path");
  });
  let first!: Promise<void>, second!: Promise<void>;
  await act(async () => {
    first = result.current.onSubmit();
    second = result.current.onSubmit();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  const calls = mocks.createPath.mock.calls.length;
  await act(async () => {
    finish({ id: "saved-path" });
    await Promise.all([first, second]);
  });
  expect(calls).toBe(1);
  expect(onSaved).toHaveBeenCalledOnce();
});

it("submit bị bỏ qua vẫn hủy hành vi gửi form HTML và không lan lên form cha", async () => {
  let finish!: () => void;
  mocks.createPath.mockReturnValue(
    new Promise<void>((resolve) => {
      finish = resolve;
    }),
  );
  const { result } = renderHook(() => usePagePathForm({ onSaved: vi.fn() }));
  act(() => {
    result.current.form.setValue("name", "QA path");
    result.current.form.setValue("segment", "qa-path");
  });
  const firstEvent = { preventDefault: vi.fn(), stopPropagation: vi.fn(), persist: vi.fn() };
  const secondEvent = { preventDefault: vi.fn(), stopPropagation: vi.fn(), persist: vi.fn() };
  let first!: Promise<void>;
  await act(async () => {
    first = result.current.onSubmit(firstEvent as never);
    await result.current.onSubmit(secondEvent as never);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  const prevented = secondEvent.preventDefault.mock.calls.length;
  await act(async () => {
    finish();
    await first;
  });
  expect(prevented).toBeGreaterThan(0);
  expect(secondEvent.stopPropagation).toHaveBeenCalledOnce();
  expect(mocks.createPath).toHaveBeenCalledOnce();
});

it("đường dẫn lỗi lưu giữ nháp và có thể gửi lại thành công", async () => {
  mocks.createPath
    .mockRejectedValueOnce(new Error("QA unavailable"))
    .mockResolvedValueOnce({ id: "saved-path" });
  const onSaved = vi.fn();
  const { result } = renderHook(() => usePagePathForm({ onSaved }));
  act(() => {
    result.current.form.setValue("name", "QA retry");
    result.current.form.setValue("segment", "qa-retry");
  });
  await act(async () => {
    await result.current.onSubmit();
  });
  expect(result.current.form.getValues("name")).toBe("QA retry");
  expect(result.current.form.formState.errors.root?.message).toBe("QA unavailable");
  expect(onSaved).not.toHaveBeenCalled();
  await act(async () => {
    await result.current.onSubmit();
  });
  expect(mocks.createPath).toHaveBeenCalledTimes(2);
  expect(onSaved).toHaveBeenCalledOnce();
});
