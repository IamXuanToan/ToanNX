/**
 * Schema xác thực dữ liệu Form Thẻ (Tag).
 */

import { z } from "zod";

import type { Tag, TagCreateInput } from "../types/tag.types";

import type { NovelFormTranslate } from "../types/novel-form.types";

/**
 * Tạo schema xác thực form thẻ phân loại.
 *
 * @param t - Hàm dịch i18n thông báo lỗi.
 * @returns Zod schema.
 */
export function tagSchema(t: NovelFormTranslate) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, t("required"))
      .max(100, t("maxLength", { count: 100 })),
    slug: z
      .string()
      .trim()
      .max(100, t("maxLength", { count: 100 }))
      .optional(),
  });
}

/**
 * Cấu trúc dữ liệu `TagFormValues` dùng cho thẻ truyện theo các trường được khai báo.
 */
export type TagFormValues = z.infer<ReturnType<typeof tagSchema>>;

/**
 * Giá trị mặc định của thẻ truyện khi người dùng chưa cấu hình riêng.
 */
export const TAG_DEFAULTS: TagFormValues = {
  name: "",
  slug: "",
};

/**
 * Chuyển dữ liệu Tag từ backend thành dữ liệu khởi tạo cho form.
 *
 * @param tag - Dữ liệu thẻ từ backend.
 * @returns Giá trị form.
 */
export function fromTag(tag: Tag): TagFormValues {
  return {
    name: tag.name,
    slug: tag.slug,
  };
}

/**
 * Chuyển giá trị form thành payload gửi API.
 *
 * @param values - Giá trị form thẻ.
 * @returns Payload hợp lệ cho API `tagService`.
 */
export function toTagInput(values: TagFormValues): TagCreateInput {
  return {
    name: values.name.trim(),
    slug: values.slug?.trim() || undefined,
  };
}
