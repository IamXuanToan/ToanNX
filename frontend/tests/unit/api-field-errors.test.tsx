// @vitest-environment jsdom
import { renderHook } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { expect, it } from "vitest";

import en from "@/messages/en.json";
import vi from "@/messages/vi.json";
import { API_VALIDATION_DETAILS } from "@/shares/constants/api-validation";
import { useApiFieldErrors } from "@/shares/hooks/use-api-field-errors";
import { ApiError } from "@/shares/lib/api/api-error";

/**
 * Mount hook cùng bản dịch thật để kiểm cả fallback và locale.
 * @param locale - Ngôn ngữ cần kiểm.
 * @returns Hook và các helper RTL để đọc hàm ánh xạ lỗi.
 */
function renderFields(locale: "vi" | "en") {
  return renderHook(() => useApiFieldErrors(), {
    wrapper: ({ children }) => (
      <NextIntlClientProvider locale={locale} messages={locale === "vi" ? vi : en}>
        {children}
      </NextIntlClientProvider>
    ),
  });
}

it.each(["vi", "en"] as const)("dịch mã field theo %s, giữ root code và ApiError gốc", (locale) => {
  const error = new ApiError({
    status: 400,
    code: "VALIDATION_ERROR",
    message: "QA legacy",
    details: {
      purchase_price: ["QA backend message"],
      [API_VALIDATION_DETAILS.fieldCodes]: { purchase_price: "DECIMAL_PRECISION_EXCEEDED" },
    },
  });
  const { result } = renderFields(locale);
  const expected = (locale === "vi" ? vi : en).errors.codes.DECIMAL_PRECISION_EXCEEDED;
  expect(result.current(error)).toEqual({ purchasePrice: expected });
  expect(error.code).toBe("VALIDATION_ERROR");
  expect(error.fieldErrors()).toEqual({ purchase_price: "QA backend message" });
});

it.each([undefined, null, [], { purchase_price: "QA_UNKNOWN_CODE" }])(
  "metadata không hợp lệ/không có bản dịch giữ message legacy: %j",
  (metadata) => {
    const { result } = renderFields("en");
    const error = new ApiError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "QA legacy",
      details: { purchase_price: ["QA legacy"], [API_VALIDATION_DETAILS.fieldCodes]: metadata },
    });
    expect(result.current(error)).toEqual({ purchasePrice: "QA legacy" });
  },
);

it.each(["vi", "en"] as const)("dịch lỗi thứ tự ngày và chuẩn hóa returned_date ở %s", (locale) => {
  const { result } = renderFields(locale);
  const error = new ApiError({
    status: 400,
    code: "VALIDATION_ERROR",
    message: "QA legacy",
    details: {
      returned_date: ["Ngày nhận lại phải lớn hơn hoặc bằng ngày gửi."],
      [API_VALIDATION_DETAILS.fieldCodes]: {
        returned_date: "WORKSPACE_CLAIM_RETURN_BEFORE_SUBMISSION",
      },
    },
  });
  expect(result.current(error)).toEqual({
    returnedDate: (locale === "vi" ? vi : en).errors.codes.WORKSPACE_CLAIM_RETURN_BEFORE_SUBMISSION,
  });
});

it("lỗi không phải ApiError không tạo field giả", () => {
  const { result } = renderFields("vi");
  expect(result.current(new Error("QA"))).toEqual({});
});
