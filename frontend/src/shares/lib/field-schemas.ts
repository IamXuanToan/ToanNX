import { z } from "zod";

import { CURRENCY_CODES, type MoneyCurrency } from "@/shares/constants/currency";

import { sanitizeSlugInput, SLUG_INPUT_MAX_LENGTH, SLUG_VALUE_REGEX } from "./code-slug-input";
/**
 * Tạo schema email, loại khoảng trắng hai đầu trước khi kiểm tra định dạng.
 *
 * @param invalid - Thông báo i18n khi email sai định dạng.
 * @param required - Thông báo cho giá trị rỗng; bỏ qua thì dùng thông báo sai định dạng.
 * @returns Schema Zod trả chuỗi email đã trim khi hợp lệ.
 */
export function emailField(invalid: string, required?: string) {
  const text = z.string().trim();
  return (required ? text.min(1, required) : text).pipe(z.email(invalid));
}
/**
 * Tạo schema kiểm độ dài mật khẩu, giữ nguyên nội dung kể cả khoảng trắng.
 *
 * @param minimum - Số ký tự tối thiểu được chấp nhận.
 * @param message - Thông báo i18n khi mật khẩu ngắn hơn giới hạn.
 * @returns Schema Zod trả mật khẩu gốc khi đạt độ dài tối thiểu.
 */
export function passwordField(minimum: number, message: string) {
  return z.string().min(minimum, message);
}
/**
 * Tạo schema chuẩn hóa Unicode và kiểm slug theo hợp đồng URL của backend.
 *
 * @param message - Thông báo i18n khi slug sai định dạng hoặc độ dài.
 * @param options - required mặc định true; preserveCase mặc định false để đổi về chữ thường.
 * @param options.required - Thông báo hoặc cờ bắt buộc nhập của trường. Mặc định `true`.
 * @param options.preserveCase - Cờ giữ nguyên chữ hoa/thường khi chuẩn hóa slug. Mặc định `false`.
 * @returns Schema Zod trả slug đã chuẩn hóa, dài từ 3 đến giới hạn chung; cho rỗng khi tùy chọn.
 */
export function slugField(
  message: string,
  { required = true, preserveCase = false }: { required?: boolean; preserveCase?: boolean } = {},
) {
  return z
    .string()
    .transform((val) => sanitizeSlugInput(val, { preserveCase }))
    .refine(
      (value) =>
        (!required && value === "") ||
        (value.length >= 3 &&
          value.length <= SLUG_INPUT_MAX_LENGTH &&
          SLUG_VALUE_REGEX.test(value)),
      { message },
    );
}
/**
 * Tạo schema số tiền không âm trong vùng số an toàn của JavaScript.
 *
 * @param currency - VND chỉ nhận số nguyên; ngoại tệ nhận tối đa hai chữ số thập phân.
 * @param message - Thông báo i18n khi sai kiểu, vượt giới hạn hoặc sai phần thập phân.
 * @returns Schema Zod trả số tiền hợp lệ và giữ nguyên giá trị đầu vào.
 */
export function moneyField(currency: MoneyCurrency, message: string) {
  return z
    .number({ error: message })
    .nonnegative(message)
    .max(Number.MAX_SAFE_INTEGER, message)
    .refine(
      (value) =>
        currency === CURRENCY_CODES.VND
          ? Number.isInteger(value)
          : Math.abs(value * 100 - Math.round(value * 100)) < 1e-6,
      { message },
    );
}
