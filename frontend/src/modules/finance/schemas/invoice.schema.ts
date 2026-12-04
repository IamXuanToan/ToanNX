import { z } from "zod";

/** Bộ dịch lỗi bắt buộc, số tiền/tỷ giá và chứng từ đính kèm. */
type Translate = (key: "required" | "positive" | "attachments") => string;

/** Tên trường form hóa đơn có thể nhận lỗi từ BE. */
export const INVOICE_FORM_FIELDS = [
  "docTypeRefId",
  "docType",
  "number",
  "issuer",
  "issuerTaxCode",
  "issuedOn",
  "periodFrom",
  "periodTo",
  "platformId",
  "currencyId",
  "originalAmount",
  "originalTaxAmount",
  "exchangeRate",
  "attachmentIds",
  "incomeIds",
  "note",
] as const;

const NUMBER = /^\d+(\.\d+)?$/;
const MIN_MANUAL_EXCHANGE_RATE = 0.000001;

/**
 * Kiểm nháp hóa đơn giữ tiền/tỷ giá dưới dạng chuỗi, bắt buộc có file chứng từ.
 *
 * @param t - Hàm dịch `finance.validation`.
 * @param options - UUID tiền gốc để bỏ kiểm ô tỷ giá đang ẩn; mặc định kiểm mọi tiền tệ.
 * @param options.baseCurrencyId - Khóa chính tiền tệ gốc để phân biệt khoản ngoại tệ cần tỷ giá.
 * @returns Schema nhận field UI và kiểm tỷ giá khi chọn nhập tay.
 */
export function invoiceSchema(t: Translate, options: { baseCurrencyId?: string } = {}) {
  return z
    .object({
      docTypeRefId: z.string().optional(),
      docType: z.enum(["WITHHOLDING_CERTIFICATE", "INVOICE", "STATEMENT", "CONTRACT", "OTHER"]),
      number: z.string().max(100),
      issuer: z.string().trim().min(1, t("required")).max(255),
      issuerTaxCode: z.string().max(50),
      issuedOn: z.string().min(1, t("required")),
      periodFrom: z.string(),
      periodTo: z.string(),
      platformId: z.string(),
      currencyId: z.string().min(1, t("required")),
      originalAmount: z.string().regex(NUMBER, t("positive")),
      originalTaxAmount: z.string(),
      rateSource: z.enum(["API", "MANUAL"]),
      exchangeRate: z.string(),
      attachmentIds: z.array(z.string()).min(1, t("attachments")),
      incomeIds: z.array(z.string()),
      note: z.string().max(2000),
    })
    .superRefine((value, ctx) => {
      if (
        value.currencyId !== options.baseCurrencyId &&
        value.rateSource === "MANUAL" &&
        (!NUMBER.test(value.exchangeRate) ||
          !Number.isFinite(Number(value.exchangeRate)) ||
          Number(value.exchangeRate) < MIN_MANUAL_EXCHANGE_RATE)
      ) {
        ctx.addIssue({ code: "custom", path: ["exchangeRate"], message: t("positive") });
      }
      if (value.originalTaxAmount && !NUMBER.test(value.originalTaxAmount)) {
        ctx.addIssue({ code: "custom", path: ["originalTaxAmount"], message: t("positive") });
      }
    });
}

/** Nháp hóa đơn, tiền/tỷ giá dạng chuỗi và quan hệ là danh sách UUID. */
export type InvoiceFormValues = z.infer<ReturnType<typeof invoiceSchema>>;
