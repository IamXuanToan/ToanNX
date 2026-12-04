import { describe, expect, it } from "vitest";
import { invoiceSchema } from "@/modules/finance/schemas/invoice.schema";

/** Nháp tối thiểu với ngoại tệ và tỷ giá tay; không gọi dịch vụ tỷ giá. */
const draft = {
  docTypeRefId: "",
  docType: "OTHER" as const,
  number: "QA",
  issuer: "QA",
  issuerTaxCode: "",
  issuedOn: "2026-12-03",
  periodFrom: "",
  periodTo: "",
  platformId: "",
  currencyId: "usd",
  originalAmount: "0.0100",
  originalTaxAmount: "0.0100",
  rateSource: "MANUAL" as const,
  exchangeRate: "1.000000",
  attachmentIds: ["file"],
  incomeIds: [],
  note: "",
};

describe("tỷ giá hóa đơn theo contract và ô đang hiển thị", () => {
  it.each(["0", "0.000000", "0.0000001", "-1", ""])(
    "từ chối tỷ giá %s tại đúng ô",
    (exchangeRate) => {
      const result = invoiceSchema((key) => key).safeParse({ ...draft, exchangeRate });
      expect(result.success).toBe(false);
      if (!result.success)
        expect(result.error.issues.some((issue) => issue.path[0] === "exchangeRate")).toBe(true);
    },
  );
  it.each(["0.000001", "123456789012.123456"])("giữ nguyên tỷ giá hợp lệ %s", (exchangeRate) => {
    const result = invoiceSchema((key) => key).parse({ ...draft, exchangeRate });
    expect(result.exchangeRate).toBe(exchangeRate);
  });
  it("không bắt tỷ giá tay đang ẩn khi đổi về tiền gốc", () => {
    expect(
      invoiceSchema((key) => key, { baseCurrencyId: "vnd" }).safeParse({
        ...draft,
        currencyId: "vnd",
        exchangeRate: "",
      }).success,
    ).toBe(true);
  });
});
