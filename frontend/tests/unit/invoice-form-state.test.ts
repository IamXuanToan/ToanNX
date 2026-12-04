// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useInvoiceForm } from "@/modules/finance/components/invoice/hooks/use-invoice-form";
import type { Invoice } from "@/modules/finance/types/invoice.types";
import { ApiError } from "@/shares/lib/api/api-error";
import { initializeServerTime } from "@/shares/lib/server-time";

const { save, push, currencies } = vi.hoisted(() => ({
  save: vi.fn(),
  push: vi.fn(),
  currencies: { data: undefined as Record<string, unknown>[] | undefined },
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/modules/system/hooks/use-currency-options", () => ({
  useCurrencyOptions: () => currencies,
}));
vi.mock("@/modules/finance/hooks/use-finance-routes", () => ({
  useFinanceRoutes: () => ({ invoiceDetail: (id: string) => "/invoice/" + id }),
}));
vi.mock("@/modules/finance/hooks/use-platform-options", () => ({
  usePlatformOptions: () => ({ data: [] }),
}));
vi.mock("@/modules/finance/hooks/use-income-options", () => ({
  useIncomeOptions: () => ({ data: [] }),
}));
vi.mock("@/modules/finance/hooks/use-save-invoice", () => ({
  useSaveInvoice: () => ({ mutateAsync: save, isPending: false }),
}));
vi.mock("@/shares/hooks/use-api-error-message", () => ({
  useApiErrorMessage: () => () => "QA root error",
}));

/**
 * Snapshot hóa đơn đầy đủ, tiền/tỷ giá theo Decimal API và file chỉ có URL nội bộ.
 * @param overrides - Field cần thay riêng cho case kiểm.
 * @returns Hóa đơn hợp lệ về kiểu, không gọi storage hoặc provider.
 */
function invoiceRecord(overrides: Partial<Invoice> = {}): Invoice {
  return {
    id: "invoice-a",
    ownerId: "owner",
    ownerEmail: "qa@example.test",
    ownerName: "QA",
    ownerUsername: "qa",
    docType: "OTHER",
    docTypeRef: null,
    number: "QA",
    issuer: "QA issuer",
    issuerTaxCode: "",
    issuedOn: "2026-12-03",
    periodFrom: null,
    periodTo: null,
    platformId: null,
    platformName: null,
    currencyId: "usd",
    currencyCode: "USD",
    currencySymbol: "$",
    currencyDecimalPlaces: 2,
    originalAmount: "90071992547409.9300",
    originalTaxAmount: "0.0000",
    exchangeRate: "100.000000",
    rateSource: "MANUAL",
    rateDate: "2026-12-03",
    amount: "9007199254740993",
    taxAmount: "0",
    attachments: [
      {
        id: "file-a",
        url: "/api/v1/system/attachments/file-a/content",
        visibility: "private",
        originalName: "qa-invoice.pdf",
        contentType: "application/pdf",
        size: 10,
      },
    ],
    incomeIds: [],
    reconciliation: {
      incomeCount: 0,
      incomeAmount: "0",
      incomeTaxAmount: "0",
      incomeGrossAmount: "0",
      grossDifference: "9007199254740993",
      taxDifference: "0",
    },
    note: "",
    createdAt: "2026-12-03T00:00:00Z",
    updatedAt: "2026-12-03T00:00:00Z",
    ...overrides,
  };
}
beforeEach(() => {
  vi.clearAllMocks();
  currencies.data = [
    { id: "vnd", code: "VND", name: "VND", isBase: true, isActive: true },
    { id: "usd", code: "USD", name: "USD", isBase: false, isActive: true },
  ];
  save.mockResolvedValue(invoiceRecord());
});
afterEach(() => vi.useRealTimers());

it.each([
  {
    originalAmount: "90071992547409.9300",
    originalTaxAmount: "0.0000",
    exchangeRate: "100.000000",
  },
  { originalAmount: "0.0100", originalTaxAmount: "0.0100", exchangeRate: "123456789012.123456" },
])("mở sửa chỉ đổi ghi chú giữ Decimal $originalAmount và tỷ giá $exchangeRate", async (values) => {
  const invoice = invoiceRecord(values);
  save.mockResolvedValue({ ...invoice, note: "QA updated" });
  const { result } = renderHook(() => useInvoiceForm(invoice));
  act(() => result.current.form.setValue("note", "QA updated", { shouldDirty: true }));
  await act(async () => {
    await result.current.onSubmit();
  });
  expect(save).toHaveBeenCalledOnce();
  expect(save.mock.calls[0][0]).toEqual(expect.objectContaining(values));
  expect(result.current.form.getFieldState("note").isDirty).toBe(false);
});

it.each(["2001-01-01T00:00:00Z", "2040-12-31T23:59:00Z"])(
  "ngày lập theo giờ server Việt Nam khi đồng hồ thiết bị là %s",
  (deviceTime) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(deviceTime));
    initializeServerTime(Date.parse("2026-12-02T18:15:00Z"));
    const { result } = renderHook(() => useInvoiceForm());
    expect(result.current.form.getValues("issuedOn")).toBe("2026-12-03");
  },
);

it("tiền tệ tải xong không xóa issuer/note đang nhập và vẫn chọn VND", async () => {
  currencies.data = undefined;
  const { result, rerender } = renderHook(() => useInvoiceForm());
  act(() => {
    result.current.form.setValue("issuer", "Nháp đơn vị phát hành", { shouldDirty: true });
    result.current.form.setValue("note", "Nháp ghi chú", { shouldDirty: true });
  });
  currencies.data = [{ id: "vnd", code: "VND", name: "VND", isBase: true, isActive: true }];
  rerender();
  await waitFor(() => expect(result.current.form.getValues("currencyId")).toBe("vnd"));
  expect(result.current.form.getValues("issuer")).toBe("Nháp đơn vị phát hành");
  expect(result.current.form.getValues("note")).toBe("Nháp ghi chú");
});

it("refetch cùng UUID giữ note dirty và nhận issuer sạch mới", async () => {
  const invoice = invoiceRecord();
  const { result, rerender } = renderHook(({ record }) => useInvoiceForm(record), {
    initialProps: { record: invoice },
  });
  act(() => result.current.form.setValue("note", "Nháp hóa đơn", { shouldDirty: true }));
  rerender({ record: { ...invoice, issuer: "Server issuer" } });
  await waitFor(() => expect(result.current.form.getValues("issuer")).toBe("Server issuer"));
  expect(result.current.form.getValues("note")).toBe("Nháp hóa đơn");
});

it("đổi ngoại tệ về tiền gốc không gửi tỷ giá tay trống đang ẩn", async () => {
  const { result } = renderHook(() => useInvoiceForm(invoiceRecord()));
  act(() => {
    result.current.form.setValue("currencyId", "vnd");
    result.current.form.setValue("rateSource", "MANUAL");
    result.current.form.setValue("exchangeRate", "");
  });
  await act(async () => result.current.onSubmit());
  expect(save).toHaveBeenCalledOnce();
  expect(save.mock.calls[0][0]).toMatchObject({ rateSource: "API", exchangeRate: null });
});

it("lỗi issued_on/doc_type_ref_id đặt vào ô ngày/loại chứng từ", async () => {
  save.mockRejectedValueOnce(
    new ApiError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "QA root",
      details: { issued_on: ["QA date"], doc_type_ref_id: ["QA inactive"] },
    }),
  );
  const { result } = renderHook(() => useInvoiceForm(invoiceRecord()));
  await act(async () => {
    await result.current.onSubmit();
  });
  expect(result.current.form.getFieldState("issuedOn").error?.message).toBe("QA date");
  expect(result.current.form.getFieldState("docType").error?.message).toBe("QA inactive");
  expect(result.current.form.getFieldState("docTypeRefId").error).toBeUndefined();
  await act(async () =>
    result.current.selectDocType({ id: "type-active", name: "QA active", isActive: true }, "OTHER"),
  );
  await waitFor(() => expect(result.current.form.getFieldState("docType").error).toBeUndefined());
});

it("hai submit hóa đơn cùng lượt chỉ lưu và điều hướng một lần", async () => {
  let finish!: (record: Invoice) => void;
  save.mockReturnValue(
    new Promise<Invoice>((resolve) => {
      finish = resolve;
    }),
  );
  const { result } = renderHook(() => useInvoiceForm());
  act(() => {
    result.current.form.setValue("issuer", "QA issuer");
    result.current.form.setValue("originalAmount", "1");
    result.current.form.setValue("attachmentIds", ["file-a"]);
  });
  let first!: Promise<void>, second!: Promise<void>;
  await act(async () => {
    first = result.current.onSubmit();
    second = result.current.onSubmit();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  const calls = save.mock.calls.length;
  await act(async () => {
    finish(invoiceRecord());
    await Promise.all([first, second]);
  });
  expect(calls).toBe(1);
  expect(push).toHaveBeenCalledOnce();
});

it("đổi UUID nhận file của hóa đơn mới và bỏ file hiển thị cũ", async () => {
  const first = invoiceRecord();
  const second = invoiceRecord({
    id: "invoice-b",
    attachments: [{ ...first.attachments[0], id: "file-b", originalName: "qa-b.pdf" }],
  });
  const { result, rerender } = renderHook(({ record }) => useInvoiceForm(record), {
    initialProps: { record: first },
  });
  rerender({ record: second });
  await waitFor(() => expect(result.current.form.getValues("attachmentIds")).toEqual(["file-b"]));
  expect(result.current.files.map((file) => file.id)).toEqual(["file-b"]);
});
