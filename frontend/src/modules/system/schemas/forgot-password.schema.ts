import { z } from "zod";

/**
 * Các giá trị hợp lệ của `forgot-password.schema`: `emailRequired`, `emailInvalid`.
 */
type Translate = (key: "emailRequired" | "emailInvalid") => string;

/**
 * Schema validate form quên mật khẩu.
 *
 * @param t - Hàm dịch thông báo lỗi.
 * @returns Zod schema.
 */
export function createForgotPasswordSchema(t: Translate) {
  return z.object({
    email: z.string().trim().min(1, t("emailRequired")).email(t("emailInvalid")).max(254),
  });
}

/**
 * Cấu trúc dữ liệu `ForgotPasswordFormValues` dùng cho `forgot-password.schema` theo các trường được khai báo.
 */
export type ForgotPasswordFormValues = z.infer<ReturnType<typeof createForgotPasswordSchema>>;
