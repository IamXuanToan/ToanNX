// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useIncomeForm } from "@/modules/finance/components/income/hooks/use-income-form";
import { incomeSchema } from "@/modules/finance/schemas/income.schema";
import type { Income } from "@/modules/finance/types/income.types";
import { ApiError } from "@/shares/lib/api/api-error";

const { state, save, push, resolveTax } = vi.hoisted(() => ({
  state: {
    currencies: [] as Record<string, unknown>[],
    platforms: [] as Record<string, unknown>[],
  },
  save: vi.fn(),
  push: vi.fn(),
  resolveTax: vi.fn(),
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/modules/finance/hooks/use-finance-routes", () => ({
  useFinanceRoutes: () => ({ incomeDetail: (id: string) => `/income/${id}` }),
}));
vi.mock("@/modules/system/hooks/use-currency-options", () => ({
  useCurrencyOptions: () => ({ data: state.currencies }),
}));
vi.mock("@/modules/system/hooks/use-exchange-rate-resolve", () => ({
  useExchangeRateResolve: () => ({ isFetching: false, isError: false }),
}));
vi.mock("@/modules/finance/hooks/use-platform-tax-rate-resolve", () => ({
  usePlatformTaxRateResolve: (...args: unknown[]) => {
    resolveTax(...args);
    return { isFetching: false, isError: false };
  },
}));
vi.mock("@/modules/finance/hooks/use-platform-options", () => ({
  usePlatformOptions: () => ({ data: state.platforms }),
}));
vi.mock("@/modules/finance/hooks/use-save-income", () => ({
  useSaveIncome: () => ({ mutateAsync: save, isPending: false }),
}));
vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => () => "Lỗi lưu",
}));

const base = {
  receivedAt: "2026-11-30T00:30",
  platformId: "",
  currencyId: "vnd",
  originalAmount: "100000",
  rateSource: "API" as const,
  exchangeRate: "",
  content: "QA",
  note: "",
  isTaxManual: false,
  taxWithheld: false,
  taxRate: "0",
  taxAmount: "",
};
beforeEach(() => {
  vi.clearAllMocks();
  state.currencies = [];
  state.platforms = [];
  save.mockResolvedValue({ id: "saved" });
});

it("tiền tệ tải chậm/refetch không xóa nháp hoặc đổi ngày nhận", async () => {
  const { result, rerender } = renderHook(() => useIncomeForm());
  act(() => {
    result.current.form.setValue("content", "Nháp đang nhập");
    result.current.form.setValue("receivedAt", base.receivedAt);
    result.current.form.setValue("originalAmount", "123.4567");
  });
  state.currencies = [{ id: "vnd", isBase: true, isActive: true }];
  rerender();
  await waitFor(() => expect(result.current.form.getValues("currencyId")).toBe("vnd"));
  state.currencies = [...state.currencies];
  rerender();
  expect(result.current.form.getValues()).toMatchObject({
    content: "Nháp đang nhập",
    receivedAt: base.receivedAt,
    originalAmount: "123.4567",
  });
  expect(resolveTax).toHaveBeenLastCalledWith(undefined, "2026-11-30");
});

it("lỗi snake_case của API hiện đúng trường và giữ nội dung form", async () => {
  save.mockRejectedValue(
    new ApiError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Sai",
      details: { platform_id: ["Nền tảng đã tắt"], original_amount: ["Số tiền sai"] },
    }),
  );
  const { result } = renderHook(() => useIncomeForm());
  act(() => result.current.form.reset(base));
  await act(async () => {
    await result.current.onSubmit();
  });
  expect(result.current.form.getFieldState("platformId").error?.message).toBe("Nền tảng đã tắt");
  expect(result.current.form.getFieldState("originalAmount").error?.message).toBe("Số tiền sai");
  expect(result.current.form.getValues("content")).toBe("QA");
});

it("sửa tên nền tảng đã chọn không đổi tiền tệ người dùng vừa chọn", () => {
  state.platforms = [{ id: "platform", defaultCurrencyId: "vnd" }];
  const { result } = renderHook(() => useIncomeForm());
  act(() => {
    result.current.form.setValue("platformId", "platform");
    result.current.form.setValue("currencyId", "usd");
    result.current.onPlatformChange("platform");
  });
  expect(result.current.form.getValues("currencyId")).toBe("usd");
});

it("payload giữ nguyên chuỗi tiền/tỷ giá và tỷ giá tay không báo lỗi API", async () => {
  state.currencies = [{ id: "usd", isBase: false, isActive: true }];
  const { result } = renderHook(() => useIncomeForm());
  act(() =>
    result.current.form.reset({
      ...base,
      currencyId: "usd",
      rateSource: "MANUAL",
      originalAmount: "12345678901234.5678",
      exchangeRate: "1.123456",
    }),
  );
  await act(async () => {
    await result.current.onSubmit();
  });
  expect(save).toHaveBeenCalledWith(
    expect.objectContaining({ originalAmount: "12345678901234.5678", exchangeRate: "1.123456" }),
  );
  expect(result.current.preview.rateError).toBe(false);
});

it("giao dịch ngân hàng đã khóa không bắt số gốc trống và không gửi lại tiền/ngày", async () => {
  state.currencies = [{ id: "vnd", isBase: true, isActive: true }];
  const item = {
    ...base,
    id: "bank",
    receivedAt: "2026-11-30T05:00:00Z",
    originalAmount: null,
    exchangeRate: "1.000000",
    amount: "100000",
    source: "SEPAY",
    amountStatus: "OK",
  } as unknown as Income;
  const { result } = renderHook(() => useIncomeForm(item));
  await act(async () => {
    await result.current.onSubmit();
  });
  expect(save).toHaveBeenCalledTimes(1);
  for (const field of ["originalAmount", "receivedAt", "exchangeRate", "rateSource"])
    expect(save.mock.calls[0][0]).not.toHaveProperty(field);
});

it("schema chặn 0/tỷ giá 0/thuế 100 và không giữ lỗi tỷ giá ẩn ở VNĐ", () => {
  const schema = incomeSchema((key) => key, { baseCurrencyId: "vnd" });
  expect(schema.safeParse({ ...base, originalAmount: "0" }).success).toBe(false);
  expect(
    schema.safeParse({ ...base, currencyId: "usd", rateSource: "MANUAL", exchangeRate: "0" })
      .success,
  ).toBe(false);
  expect(
    schema.safeParse({ ...base, isTaxManual: true, taxWithheld: true, taxRate: "100" }).success,
  ).toBe(false);
  expect(schema.safeParse({ ...base, rateSource: "MANUAL", exchangeRate: "" }).success).toBe(true);
  expect(schema.safeParse({ ...base, receivedAt: "sai" }).success).toBe(false);
});
