"use client";

import { useState } from "react";

import { isSearchQueryTooLong } from "@/shares/lib/search-text";

/**
 * Giữ bản đang gõ tách khỏi từ khóa đã áp dụng; kiểm giới hạn trước khi gửi khi nhấn Enter hoặc bấm xóa.
 *
 * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param onValueChange - Callback nhận giá trị mới của control.
 * @returns Trạng thái và các thao tác tìm kiếm, gồm `draft`, `setDraft`, `submit`, `clear`, `hasError`.
 */
export function useSearchInput(value: string, onValueChange: (value: string) => void) {
  const [draft, setDraftState] = useState(value);
  const [previousValue, setPreviousValue] = useState(value);
  const [hasError, setHasError] = useState(false);

  if (previousValue !== value) {
    setPreviousValue(value);
    setDraftState(value);
    setHasError(false);
  }

  /**
   * Cập nhật giá trị nháp cho tìm kiếm.
   *
   * @param next - Giá trị kế tiếp cần áp dụng vào trạng thái hiện tại.
   */
  const setDraft = (next: string) => {
    setDraftState(next);
    if (hasError && !isSearchQueryTooLong(next)) {
      setHasError(false);
    }
  };

  /**
   * Gửi dữ liệu biểu mẫu sau khi kiểm tra các điều kiện của thao tác.
   */
  const submit = () => {
    const keyword = draft.trim();
    if (isSearchQueryTooLong(keyword)) {
      setHasError(true);
      return;
    }
    setHasError(false);
    setDraftState(keyword);
    onValueChange(keyword);
  };

  /**
   * Xóa giá trị nhập hoặc trạng thái chọn hiện tại.
   */
  const clear = () => {
    setHasError(false);
    setDraftState("");
    onValueChange("");
  };

  return { draft, setDraft, submit, clear, hasError };
}
