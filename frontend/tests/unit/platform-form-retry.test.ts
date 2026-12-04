// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { usePlatformForm } from "@/modules/finance/components/platform/hooks/use-platform-form";

const mocks = vi.hoisted(() => ({ save: vi.fn(), rules: vi.fn(), push: vi.fn() }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("@/modules/system/hooks/use-currency-options", () => ({
  useCurrencyOptions: () => ({
    data: [{ id: "currency", code: "VND", name: "Đồng", isBase: true, isActive: true }],
  }),
}));
vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => (error: Error) => error.message,
}));
vi.mock("@/modules/finance/hooks/use-classification-rules", () => ({
  useClassificationRules: () => ({ data: { pagination: { total: 0 } } }),
}));
vi.mock("@/modules/finance/hooks/use-finance-routes", () => ({
  useFinanceRoutes: () => ({ platformDetail: (id: string) => `/platform/${id}` }),
}));
vi.mock("@/modules/finance/hooks/use-save-platform", () => ({
  useSavePlatform: (id?: string) => ({
    isPending: false,
    mutateAsync: (input: unknown) => mocks.save(id, input),
  }),
}));
vi.mock("@/modules/finance/hooks/use-create-platform-draft-rules", () => ({
  useCreatePlatformDraftRules: () => ({ isPending: false, mutateAsync: mocks.rules }),
}));

describe("Thử lại khi lưu nền tảng và quy tắc chưa hoàn tất", () => {
  it("giữ id đã tạo và chỉ gửi lại những quy tắc còn thiếu", async () => {
    const onSaved = vi.fn();
    mocks.save.mockResolvedValue({
      id: "saved-platform",
      name: "QA",
      defaultCurrencyId: "currency",
    });
    mocks.rules
      .mockImplementationOnce(async ({ onCreated }) => {
        onCreated("first");
        throw new Error("Lỗi kết nối khi lưu quy tắc thứ hai");
      })
      .mockImplementationOnce(async ({ onCreated }) => onCreated("second"));
    const { result } = renderHook(() => usePlatformForm(undefined, false, { onSaved }));
    act(() => {
      result.current.form.setValue("name", "QA");
      result.current.form.setValue("code", "qa-provider");
      result.current.form.setValue("defaultCurrencyId", "currency");
      result.current.setDraftRules([
        { localId: "first", name: "Một", pattern: "ONE", priority: 1, isActive: true },
        { localId: "second", name: "Hai", pattern: "TWO", priority: 2, isActive: true },
      ]);
    });
    await act(() => result.current.onSubmit());
    expect(mocks.save).toHaveBeenCalledOnce();
    expect(mocks.save.mock.calls[0]?.[0]).toBeUndefined();
    expect(result.current.draftRules.map((rule) => rule.localId)).toEqual(["second"]);
    expect(onSaved).not.toHaveBeenCalled();
    await act(() => result.current.onSubmit());
    expect(mocks.save.mock.calls[1]?.[0]).toBe("saved-platform");
    expect(
      mocks.rules.mock.calls[1]?.[0].drafts.map((rule: { localId: string }) => rule.localId),
    ).toEqual(["second"]);
    expect(onSaved).toHaveBeenCalledOnce();
  });
});
