"use client";

import { useListQuery } from "@/shares/hooks/use-list-query";

import { attachmentKeys } from "../constants/query-keys";
import { attachmentService } from "../services/attachment.service";
import type { AttachmentFilters } from "../types/attachment.types";

/**
 * Tải danh sách tệp theo bộ lọc và giữ trang trước trong lúc chuyển trang.
 *
 * @param filters - Bộ lọc/phân trang được truyền tới service.
 * @param enabled - Quyền tải danh sách, mặc định true.
 * @returns Query trang tệp, giữ dữ liệu trước khi query mới hoàn tất.
 */
export function useAttachments(filters: AttachmentFilters, enabled = true) {
  return useListQuery(
    attachmentKeys.list(filters),
    (signal) => attachmentService.list(filters, signal),
    {
      enabled,
    },
  );
}
