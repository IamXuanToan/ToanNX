// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSubscriptionProviderSelect } from "@/modules/workspace/components/subscription-provider/hooks/use-subscription-provider-select";
import { useInvoiceTypeSelect } from "@/modules/finance/components/invoice-type/hooks/use-invoice-type-select";

const { providers, types, save } = vi.hoisted(() => ({
  providers: [] as Record<string, unknown>[],
  types: [] as Record<string, unknown>[],
  save: vi.fn(),
}));
vi.mock("@/modules/system/hooks/use-permission", () => ({ usePermission: () => true }));
vi.mock("@/modules/workspace/hooks/use-subscription-providers", () => ({
  useSubscriptionProviders: () => ({ data: providers, isLoading: false, isError: false }),
}));
vi.mock("@/modules/finance/hooks/use-invoice-types", () => ({
  useInvoiceTypes: () => ({ data: types, isLoading: false, isError: false }),
}));
vi.mock("@/modules/workspace/hooks/use-save-subscription-provider", () => ({
  useSaveSubscriptionProvider: () => ({ mutateAsync: save }),
}));
vi.mock("@/modules/finance/hooks/use-save-invoice-type", () => ({
  useSaveInvoiceType: () => ({ mutateAsync: save }),
}));
vi.mock("@/modules/workspace/hooks/use-delete-subscription-provider", () => ({
  useDeleteSubscriptionProvider: () => ({ mutateAsync: vi.fn() }),
}));
vi.mock("@/modules/finance/hooks/use-delete-invoice-type", () => ({
  useDeleteInvoiceType: () => ({ mutateAsync: vi.fn() }),
}));
vi.mock("@/modules/workspace/hooks/use-replace-subscription-provider", () => ({
  useReplaceSubscriptionProvider: () => ({ mutateAsync: vi.fn() }),
}));
vi.mock("@/modules/finance/hooks/use-replace-invoice-type", () => ({
  useReplaceInvoiceType: () => ({ mutateAsync: vi.fn() }),
}));

beforeEach(() => {
  providers.splice(0);
  types.splice(0);
  vi.clearAllMocks();
});

describe.each([
  { name: "Nhà cung cấp", useSelect: useSubscriptionProviderSelect, data: providers },
  { name: "Loại hóa đơn", useSelect: useInvoiceTypeSelect, data: types },
])("Danh mục DB: $name", ({ useSelect, data }) => {
  it("snapshot trùng tên DB vẫn chỉ là placeholder khi chưa có FK", () => {
    const entry = { id: "saved", name: "Tên cũ", semanticCode: "OTHER", isActive: true };
    data.push(entry);
    const onSelectionChange = vi.fn();
    const { result } = renderHook(() =>
      useSelect({ label: "Danh mục", legacyValue: "Tên cũ", onSelectionChange }),
    );
    expect(result.current.value).toBe("");
    expect(result.current.selected).toBeUndefined();
    expect(result.current.placeholder).toBe("Tên cũ");
    expect(onSelectionChange).not.toHaveBeenCalled();
  });
  it("snapshot và enum chỉ là nhãn giữ chỗ khi DB trống", () => {
    const onSelectionChange = vi.fn();
    const { result } = renderHook(() =>
      useSelect({
        label: "Danh mục",
        legacyValue: "OLD",
        legacyOptions: [{ value: "OLD", label: "Tên cũ" }],
        onSelectionChange,
      }),
    );
    expect(result.current.options).toEqual([]);
    expect(result.current.value).toBe("");
    expect(result.current.placeholder).toBe("Tên cũ");
    result.current.onValueChange("legacy:OLD");
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it("dùng đúng UUID sau refetch, không ghi đè nháp hoặc chọn snapshot", () => {
    const onSelectionChange = vi.fn();
    const input = {
      label: "Danh mục",
      referenceId: "saved",
      legacyValue: "OTHER",
      onSelectionChange,
    };
    const { result, rerender } = renderHook(() => useSelect(input));
    expect(result.current.value).toBe("");
    const entry = { id: "saved", name: "Tên trên DB", semanticCode: "OTHER", isActive: true };
    data.push(entry);
    rerender();
    expect(result.current.options.map((option) => option.value)).toEqual(["ref:saved"]);
    expect(result.current.value).toBe("ref:saved");
    expect(onSelectionChange).not.toHaveBeenCalled();
    result.current.onValueChange("ref:saved");
    expect(onSelectionChange).toHaveBeenCalledWith(entry, "OTHER");
  });

  it("thêm chờ ID do API trả về, sửa dòng khác không đổi lựa chọn form cha", async () => {
    const onSelectionChange = vi.fn();
    const { result } = renderHook(() =>
      useSelect({
        label: "Danh mục",
        referenceId: "current",
        legacyValue: "OTHER",
        onSelectionChange,
      }),
    );
    const entry = { id: "new-id", name: "Danh mục mới", semanticCode: "OTHER", isActive: true };
    save.mockResolvedValue(entry);
    const saved = await result.current.onSave({
      name: entry.name,
      semanticCode: "OTHER",
      isActive: true,
      defaultManageUrl: "",
    });
    expect(onSelectionChange).not.toHaveBeenCalled();
    result.current.onSaved(saved, "other");
    expect(onSelectionChange).not.toHaveBeenCalled();
    result.current.onSaved(saved);
    expect(onSelectionChange).toHaveBeenCalledWith(entry, "OTHER");
  });
});
