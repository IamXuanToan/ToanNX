// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useAssetForm } from "@/modules/workspace/components/asset/hooks/use-asset-form";
import { ApiError } from "@/shares/lib/api/api-error";
import type { Asset } from "@/modules/workspace/types/asset.types";
import { attachmentFixture } from "../helpers/attachment-fixture";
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

/**
 * Snapshot thiết bị đủ contract cho kiểm tiền và chuyển UUID.
 * @param price - Giá mua Decimal, mặc định 100.00.
 * @param rate - Tỷ giá Decimal, mặc định 1.000000.
 * @param isBase - Dùng VND khi true, USD khi false.
 * @returns Thiết bị chưa có chứng từ, không gọi API/storage.
 */
function assetRecord(price = "100.00", rate = "1.000000", isBase = true): Asset {
  return {
    id: "asset",
    ownerId: "owner",
    ownerEmail: "qa@example.test",
    ownerName: "QA",
    ownerUsername: "qa",
    name: "QA asset",
    brand: "",
    modelCode: "",
    category: "OTHER",
    serialNumber: "",
    imei: "",
    specs: {},
    status: "IN_USE",
    purchaseDate: "2026-12-02",
    purchasePrice: price,
    currencyId: isBase ? "vnd" : "usd",
    currencyCode: isBase ? "VND" : "USD",
    currencySymbol: "$",
    currencyDecimalPlaces: isBase ? 0 : 2,
    exchangeRate: rate,
    purchasePriceVnd: "0",
    purchaseStore: "",
    purchaseChannel: "RETAILER",
    purchaseBranchAddress: "",
    purchaseOrderCode: "",
    purchaseOrderUrl: "",
    storeWarrantyContact: "",
    warrantyType: "MANUFACTURER",
    warrantyMonths: null,
    warrantyStartDate: null,
    warrantyEndDate: null,
    warrantyProvider: "",
    warrantyNote: "",
    invoiceAttachments: [],
    notes: "",
    warrantyClaimCount: 0,
    repairCount: 0,
    totalClaimCount: 0,
    openClaimCount: 0,
    totalServiceCostVnd: "0",
    lastClaimDate: null,
    createdAt: "2026-12-02T00:00:00Z",
    updatedAt: "2026-12-02T00:00:00Z",
  };
}

it.each([
  { price: "9007199254740993.00", rate: "1.000000", isBase: true },
  { price: "0.01", rate: "123456789012.123456", isBase: false },
  { price: "100.00", rate: "1.000000", isBase: false },
])(
  "sửa ghi chú giữ nguyên tiền/tỷ giá thập phân hợp lệ từ API: $price / $rate",
  async ({ price, rate, isBase }) => {
    const asset = assetRecord(price, rate, isBase);
    state.currencies = [{ id: asset.currencyId, code: asset.currencyCode, isBase, isActive: true }];
    save.mockResolvedValue({ ...asset, notes: "QA updated note" });
    const { result } = renderHook(() => useAssetForm(asset));
    act(() => result.current.form.setValue("notes", "QA updated note", { shouldDirty: true }));
    await act(async () => {
      await result.current.onSubmit();
    });
    expect(save).toHaveBeenCalledOnce();
    expect(save.mock.calls[0][0].purchasePrice).toBe(asset.purchasePrice);
    expect(save.mock.calls[0][0].exchangeRate).toBe(asset.exchangeRate);
    expect(result.current.form.getValues("notes")).toBe("QA updated note");
    expect(result.current.form.getFieldState("notes").isDirty).toBe(false);
  },
);

it("hai submit thiết bị trước khi render pending chỉ lưu một lần", async () => {
  state.currencies = [{ id: "vnd", code: "VND", isBase: true, isActive: true }];
  let finish!: (value: unknown) => void;
  save.mockReturnValue(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  const { result } = renderHook(() => useAssetForm());
  act(() => result.current.form.setValue("name", "QA asset once"));
  let first!: Promise<void>, second!: Promise<void>;
  await act(async () => {
    first = result.current.onSubmit();
    second = result.current.onSubmit();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  const calls = save.mock.calls.length;
  await act(async () => {
    finish({ id: "saved" });
    await Promise.all([first, second]);
  });
  expect(calls).toBe(1);
  expect(push).toHaveBeenCalledOnce();
});

it("đổi UUID thiết bị thay cả ID và metadata file theo bản ghi mới", async () => {
  const first = assetRecord();
  first.invoiceAttachments = [attachmentFixture("file-a")];
  const second = { ...first, id: "asset-b", invoiceAttachments: [attachmentFixture("file-b")] };
  const { result, rerender } = renderHook(({ record }) => useAssetForm(record), {
    initialProps: { record: first },
  });
  rerender({ record: second });
  await waitFor(() =>
    expect(result.current.form.getValues("invoiceAttachmentIds")).toEqual(["file-b"]),
  );
  expect(result.current.files.map((file) => file.id)).toEqual(["file-b"]);
});
