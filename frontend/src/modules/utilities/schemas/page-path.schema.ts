import { z } from "zod";

import type { PagePath, PagePathInput } from "../types/page-path.types";

/** Bộ dịch các lỗi bắt buộc và định dạng segment của form đường dẫn. */
type Translate = (key: "required" | "segment") => string;

/** Segment: 1–32 ký tự a-z, 0-9, dấu gạch ngang giữa các nhóm (khớp BE `normalize_segment`). */
const SEGMENT = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Schema form đường dẫn giữa (một form cho trang riêng và dialog tạo/sửa nhanh).
 *
 * @param t - Hàm dịch `utilities.customPages.validation`.
 * @returns Zod schema.
 */
export function pagePathSchema(t: Translate) {
  return z.object({
    segment: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, t("required"))
      .max(32)
      .regex(SEGMENT, t("segment")),
    name: z.string().trim().min(1, t("required")).max(100),
    description: z.string().max(300),
    isActive: z.boolean(),
    position: z.number().int().min(0).max(32767),
  });
}

/** Giá trị editor, suy ra từ schema dùng chung cho trang và popup. */
export type PagePathFormValues = z.infer<ReturnType<typeof pagePathSchema>>;

/** Nháp thêm mới, không tạo bản ghi hoặc lựa chọn DB khi form mở. */
export const PAGE_PATH_DEFAULTS: PagePathFormValues = {
  segment: "",
  name: "",
  description: "",
  isActive: true,
  position: 0,
};

/** Các field hiển thị nhận lỗi validate từ API. */
export const PAGE_PATH_FORM_FIELDS = ["segment", "name", "description", "position"] as const;

/**
 * Nạp bản ghi API vào editor, không thay đổi tài nguyên gốc.
 *
 * @param path - Đường dẫn đã lưu.
 * @returns Giá trị form tương ứng, gồm trạng thái và thứ tự.
 */
export function fromPagePath(path: PagePath): PagePathFormValues {
  return {
    segment: path.segment,
    name: path.name,
    description: path.description,
    isActive: path.isActive,
    position: path.position,
  };
}

/**
 * Dựng payload từ form đã được schema kiểm tra.
 *
 * @param values - Giá trị editor hợp lệ.
 * @returns Bản sao field để service gửi lên API.
 */
export function toPagePathInput(values: PagePathFormValues): PagePathInput {
  return { ...values };
}
