"use client";

import { useState } from "react";

import { useRuleTest } from "../../../hooks/use-rule-test";

/**
 * Giữ nội dung thử và kết quả regex; không có pattern thì thử quy tắc dùng chung.
 *
 * @param pattern - Regex đang soạn, bỏ trống để chạy bộ quy tắc đã lưu.
 * @returns Nháp nội dung, callback chạy thử, kết quả và trạng thái request.
 */
export function useRuleTester(pattern?: string) {
  const [content, setContent] = useState("");
  const test = useRuleTest();
  return {
    content,
    setContent,
    /** Gửi nội dung mẫu và regex hiện tại; mutation báo kết quả hoặc lỗi. */
    run: () => test.mutate({ content, pattern }),
    result: test.data,
    isRunning: test.isPending,
  };
}
