"use client";

import { useRef, useState } from "react";

import { type SanitizeSlugOptions, sanitizeSlugInput } from "@/shares/lib/code-slug-input";

/**
 * Giữ bản đang gõ để bộ gõ tiếng Việt hoàn tất trước khi chuẩn hóa giá trị form.
 *
 * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param options - Cấu hình tùy chọn cho thao tác hoặc hook.
 * @returns Trạng thái và các thao tác `slug-input`, gồm `display`, `change`, `startComposition`,
 * `endComposition`, `blur`.
 */
export function useSlugInput(
  value: string,
  onChange: (value: string) => void,
  options?: SanitizeSlugOptions,
) {
  const [draft, setDraft] = useState<string | null>(null);
  const composing = useRef(false);
  /**
   * Chuẩn hóa giá trị nhập theo quy tắc định dạng của control.
   *
   * @param val - Giá trị mới nhận từ control hoặc dữ liệu nguồn.
   * @returns Slug đã được sanitizeSlugInput chuẩn hóa theo options hiện tại.
   */
  const sanitize = (val: string) => sanitizeSlugInput(val, options);
  return {
    display: draft ?? value,
    /**
     * Áp dụng giá trị mới sau khi chuẩn hóa dữ liệu nhập.
     *
     * @param next - Giá trị kế tiếp cần áp dụng vào trạng thái hiện tại.
     */
    change: (next: string) => {
      setDraft(next);
      if (!composing.current) onChange(sanitize(next));
    },
    /**
     * Đánh dấu đang nhập bằng IME để hoãn chuẩn hóa chuỗi.
     */
    startComposition: () => {
      composing.current = true;
    },
    /**
     * Kết thúc nhập IME và áp dụng bước chuẩn hóa còn chờ.
     *
     * @param next - Giá trị kế tiếp cần áp dụng vào trạng thái hiện tại.
     */
    endComposition: (next: string) => {
      composing.current = false;
      setDraft(next);
      onChange(sanitize(next));
    },
    /**
     * Chốt giá trị nhập khi control mất focus.
     */
    blur: () => {
      onChange(sanitize(draft ?? value));
      setDraft(null);
    },
  };
}
