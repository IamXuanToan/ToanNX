"use client";

import { useMutation } from "@tanstack/react-query";

import { classificationRuleService } from "../services/classification-rule.service";

/**
 * Quản lý thao tác ghi `rule-test`, trạng thái chờ và cập nhật cache liên quan.
 *
 * @returns Mutation thử nội dung với regex hoặc mọi quy tắc của mình.
 */
export function useRuleTest() {
  return useMutation({
    /**
     * Thực hiện `classificationRuleService.test` cho thao tác ghi dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `content`, `pattern`.
     * @param options.content - Nội dung tài liệu hoặc phần tử cần xử lý.
     * @param options.pattern - Mẫu biểu thức chính quy cần kiểm hoặc thử khớp.
     * @returns Dữ liệu phản hồi của `classificationRuleService.test`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    mutationFn: ({ content, pattern }: { content: string; pattern?: string }) =>
      classificationRuleService.test(content, pattern),
  });
}
