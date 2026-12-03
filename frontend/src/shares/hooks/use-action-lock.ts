"use client";

import { useCallback, useRef } from "react";

/**
 * Khóa ngay một tác vụ UI tới khi hoàn tất, kể cả validate async trước request.
 *
 * @returns Hàm nhận callback tác vụ; lời gọi khi đang bận bị bỏ qua cùng side effect/callback.
 */
export function useActionLock() {
  const pending = useRef(false);
  /**
   * Thực thi trọn một tác vụ, mở khóa sau thành công hoặc lỗi.
   *
   * @param action - Callback chứa validate/request và callback kết quả cần chạy đúng một lần.
   * @returns Promise hoàn tất; resolve ngay khi bỏ qua lời gọi đang trùng.
   * @throws Error Lỗi gốc của action được truyền nguyên trạng cho caller.
   */
  return useCallback(async (action: () => Promise<void> | void): Promise<void> => {
    if (pending.current) return;
    pending.current = true;
    try {
      await action();
    } finally {
      pending.current = false;
    }
  }, []);
}
