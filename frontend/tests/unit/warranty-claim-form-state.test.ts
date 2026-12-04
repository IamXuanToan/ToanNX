// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useWarrantyClaimForm } from "@/modules/workspace/components/asset-warranty-claim/hooks/use-warranty-claim-form";
import type { AssetWarrantyClaim } from "@/modules/workspace/types/asset-warranty-claim.types";
import { ApiError } from "@/shares/lib/api/api-error";
import { initializeServerTime } from "@/shares/lib/server-time";
import { attachmentFixture } from "../helpers/attachment-fixture";

const mocks = vi.hoisted(() => ({ save: vi.fn() }));
vi.mock("next-intl", () => ({
  useTranslations: () => Object.assign((key: string) => key, { has: () => false }),
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("assetId=asset-qa"),
}));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/modules/workspace/hooks/use-save-warranty-claim", () => ({
  useSaveWarrantyClaim: () => ({ mutateAsync: mocks.save, isPending: false }),
}));
vi.mock("@/modules/workspace/hooks/use-asset-options", () => ({
  useAssetOptions: () => ({ options: [{ value: "asset-qa", label: "QA asset" }] }),
}));
vi.mock("@/modules/system/hooks/use-currency-options", () => ({
  useCurrencyOptions: () => ({
    data: [
      { id: "vnd", code: "VND", isBase: true, isActive: true },
      { id: "usd", code: "USD", isBase: false, isActive: true },
    ],
  }),
}));
vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => () => "QA root",
}));
beforeEach(() => {
  vi.clearAllMocks();
  mocks.save.mockReset();
  mocks.save.mockResolvedValue(claim("1.00", "1.000000"));
});

it("đổi UUID phiếu nhận metadata file mới và bỏ file của phiếu trước", async () => {
  const first = claim("1.00", "1.000000");
  first.attachments = [attachmentFixture("file-a")];
  const second = { ...first, id: "claim-b", attachments: [attachmentFixture("file-b")] };
  const { result, rerender } = renderHook(({ record }) => useWarrantyClaimForm(record), {
    initialProps: { record: first },
  });
  rerender({ record: second });
  await waitFor(() => expect(result.current.form.getValues("attachmentIds")).toEqual(["file-b"]));
  expect(result.current.files.map((file) => file.id)).toEqual(["file-b"]);
});

it("refetch cùng phiếu giữ nháp mô tả và nhận field sạch mới", async () => {
  const first = claim("1.00", "1.000000");
  const { result, rerender } = renderHook(({ record }) => useWarrantyClaimForm(record), {
    initialProps: { record: first },
  });
  act(() => result.current.form.setValue("resolutionNotes", "Nháp kết quả", { shouldDirty: true }));
  rerender({ record: { ...first, serviceCenter: "Server center" } });
  await waitFor(() => expect(result.current.form.getValues("serviceCenter")).toBe("Server center"));
  expect(result.current.form.getValues("resolutionNotes")).toBe("Nháp kết quả");
});
afterEach(() => {
  vi.useRealTimers();
});

/**
 * Dữ liệu API giả đủ contract, cho phép kiểm round-trip Decimal mà không gọi mạng.
 * @param cost - Chi phí cần giữ nguyên.
 * @param rate - Tỷ giá cần giữ nguyên.
 * @param currencyCode - Tiền tệ của chi phí, mặc định VND.
 * @returns Phiếu đầy đủ với ngày/dữ liệu người dùng giả.
 */
function claim(
  cost: string,
  rate: string,
  currencyCode: "VND" | "USD" = "VND",
): AssetWarrantyClaim {
  return {
    id: "claim-qa",
    ownerId: "owner",
    ownerEmail: "qa@example.test",
    ownerName: "QA",
    ownerUsername: "qa",
    assetId: "asset-qa",
    assetName: "QA asset",
    assetBrand: "",
    claimCode: "QA-claim",
    claimType: "WARRANTY",
    status: "SUBMITTED",
    submittedDate: "2026-12-02",
    estimatedReturnDate: null,
    returnedDate: null,
    serviceCenter: "QA center",
    serviceCenterAddress: "",
    serviceCenterContact: "",
    externalTicketCode: "",
    issueDescription: "QA issue",
    resolutionNotes: "",
    isCoveredByWarranty: true,
    cost,
    currencyId: currencyCode.toLowerCase(),
    currencyCode,
    currencySymbol: currencyCode === "VND" ? "₫" : "$",
    currencyDecimalPlaces: currencyCode === "VND" ? 0 : 2,
    exchangeRate: rate,
    costVnd: "0",
    partWarrantyMonths: null,
    partWarrantyEndDate: null,
    attachments: [],
    createdAt: "2026-12-02T00:00:00Z",
    updatedAt: "2026-12-02T00:00:00Z",
  };
}

it.each([
  ["9007199254740993.00", "1.000000", "VND"],
  ["0.01", "123456789012.123456", "USD"],
  ["100.00", "1.000000", "USD"],
] as const)(
  "sửa ghi chú giữ chuỗi chi phí/tỷ giá %s / %s (%s)",
  async (cost, rate, currencyCode) => {
    const record = claim(cost, rate, currencyCode),
      { result } = renderHook(() => useWarrantyClaimForm(record));
    mocks.save.mockResolvedValue(record);
    act(() => result.current.form.setValue("resolutionNotes", "QA changed note"));
    await act(async () => {
      await result.current.onSubmit();
    });
    expect(mocks.save).toHaveBeenCalledOnce();
    expect.soft(mocks.save.mock.calls[0][0].cost).toBe(cost);
    expect.soft(mocks.save.mock.calls[0][0].exchangeRate).toBe(rate);
  },
);

it.each(["2001-01-01T00:00:00Z", "2040-12-31T23:59:00Z"])(
  "ngày gửi theo giờ server Việt Nam khi đồng hồ thiết bị là %s",
  (deviceTime) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(deviceTime));
    initializeServerTime(Date.parse("2026-12-02T18:15:00Z"));
    const { result } = renderHook(() => useWarrantyClaimForm());
    expect(result.current.form.getValues("submittedDate")).toBe("2026-12-03");
  },
);

it("hai submit phiếu trước pending render chỉ gọi lưu một lần", async () => {
  let finish!: (value: unknown) => void;
  mocks.save.mockReturnValue(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  const { result } = renderHook(() => useWarrantyClaimForm(claim("1.00", "1.000000")));
  let first!: Promise<void>, second!: Promise<void>;
  await act(async () => {
    first = result.current.onSubmit();
    second = result.current.onSubmit();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  const calls = mocks.save.mock.calls.length;
  await act(async () => {
    finish({ id: "saved" });
    await Promise.all([first, second]);
  });
  expect(calls).toBe(1);
});

it("lỗi returned_date từ API gắn vào ô ngày nhận lại", async () => {
  mocks.save.mockRejectedValueOnce(
    new ApiError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "QA",
      details: { returned_date: ["QA date invalid"] },
    }),
  );
  const { result } = renderHook(() => useWarrantyClaimForm(claim("1.00", "1.000000")));
  await act(async () => {
    await result.current.onSubmit();
  });
  expect(result.current.form.getFieldState("returnedDate").error?.message).toBe("QA date invalid");
  expect(result.current.form.formState.errors.root).toBeUndefined();
});
