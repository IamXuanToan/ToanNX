"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";
import { API_VALIDATION_DETAILS } from "@/shares/constants/api-validation";
import { isApiError } from "@/shares/lib/api/api-error";
import { keysToCamel } from "@/shares/lib/api/case-conversion";

/**
 * Đọc lỗi field, dịch theo mã chi tiết nếu có và chuẩn hóa snake_case về tên field FE.
 *
 * @returns Hàm đọc lỗi API; lỗi thường trả map rỗng, thông báo legacy giữ nguyên khi thiếu mã/bản dịch.
 */
export function useApiFieldErrors() {
  const t = useTranslations("errors.codes");
  /** Khóa dịch hợp lệ; mã từ API được kiểm t.has trước khi thu hẹp kiểu. */
  type ErrorCodeKey = Parameters<typeof t>[0];
  /**
   * Dịch lỗi field mà không sửa thông báo/mã trong ApiError gốc.
   *
   * @param error - Lỗi từ mutation/query cần ánh xạ về form.
   * @returns Map field camelCase tới thông báo theo locale hiện tại hoặc message legacy.
   */
  return useCallback(
    (error: unknown): Record<string, string> => {
      if (!isApiError(error)) return {};
      const fields = error.fieldErrors();
      const metadata = error.details[API_VALIDATION_DETAILS.fieldCodes];
      if (metadata && typeof metadata === "object" && !Array.isArray(metadata)) {
        const codes = metadata as Record<string, unknown>;
        for (const field of Object.keys(fields)) {
          const code = codes[field];
          if (typeof code === "string" && t.has(code as ErrorCodeKey))
            fields[field] = t(code as ErrorCodeKey);
        }
      }
      return keysToCamel<Record<string, string>>(fields);
    },
    [t],
  );
}
