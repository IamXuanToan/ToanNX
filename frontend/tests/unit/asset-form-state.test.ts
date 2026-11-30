// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useAssetForm } from "@/modules/workspace/components/asset/hooks/use-asset-form";
import { ApiError } from "@/shares/lib/api/api-error";
const { state, save, push } = vi.hoisted(() => ({
  state: { currencies: [] as Record<string, unknown>[], options: [] as Record<string, unknown>[] },
  save: vi.fn(),
  push: vi.fn(),
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/modules/system/hooks/use-permission", () => ({ usePermission: () => true }));
vi.mock("@/modules/system/hooks/use-currency-options", () => ({
  useCurrencyOptions: () => ({ data: state.currencies }),
}));
vi.mock("@/modules/workspace/hooks/use-workspace-options", () => ({
  useWorkspaceOptions: () => ({ data: state.options }),
}));
vi.mock("@/modules/workspace/hooks/use-save-asset", () => ({
  useSaveAsset: () => ({ mutateAsync: save, isPending: false }),
}));
vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => () => "Lỗi lưu",
}));
beforeEach(() => {
  state.currencies = [];
  state.options = [];
  vi.clearAllMocks();
  save.mockResolvedValue({ id: "saved" });
});

it("lỗi FK từ API hiện ở ô danh mục tương ứng, không dồn vào lỗi chung", async () => {
  state.currencies = [{ id: "vnd", code: "VND", isBase: true, isActive: true }];
  save.mockRejectedValue(
    new ApiError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Sai danh mục",
      details: { category_ref_id: ["Danh mục đã tắt"] },
    }),
  );
  const { result } = renderHook(() => useAssetForm());
  act(() => result.current.form.setValue("name", "Laptop"));
  await act(async () => {
    await result.current.onSubmit();
  });
  expect(result.current.form.getFieldState("category").error?.message).toBe("Danh mục đã tắt");
  expect(result.current.form.getFieldState("categoryRefId").error).toBeUndefined();
});
it("tải lại tiền tệ/danh mục không xóa nháp, mặc định liên kết tới ID DB", async () => {
  const { result, rerender } = renderHook(() => useAssetForm());
  act(() => result.current.form.setValue("name", "Laptop đang nhập"));
  state.currencies = [{ id: "vnd", code: "VND", isBase: true, isActive: true }];
  state.options = [
    { id: "db-category", kind: "ASSET_CATEGORY", semanticCode: "OTHER", isActive: true },
  ];
  rerender();
  await waitFor(() => expect(result.current.form.getValues("currencyId")).toBe("vnd"));
  expect(result.current.form.getValues("name")).toBe("Laptop đang nhập");
  expect(result.current.form.getValues("categoryRefId")).toBe("db-category");
  state.currencies = [...state.currencies];
  state.options = [...state.options];
  rerender();
  expect(result.current.form.getValues("name")).toBe("Laptop đang nhập");
  await act(async () => {
    await result.current.onSubmit();
  });
  expect(save.mock.calls[0][0].categoryRefId).toBe("db-category");
  expect(save.mock.calls[0][0].name).toBe("Laptop đang nhập");
});
