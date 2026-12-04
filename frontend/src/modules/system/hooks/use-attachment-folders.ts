"use client";

import { useQuery } from "@tanstack/react-query";

import { attachmentKeys } from "../constants/query-keys";
import { attachmentFolderService } from "../services/attachment-folder.service";

/**
 * Tải và cache toàn bộ cây thư mục trong phạm vi người tạo được chọn.
 *
 * @param enabled - Có quyền xem và caller đang cần cây thư mục.
 * @param scope - Phạm vi người tạo; bỏ trống theo mặc định của API.
 * @returns Query toàn bộ thư mục, hỗ trợ hủy request khi không còn dùng.
 */
export function useAttachmentFolders(enabled: boolean, scope?: readonly string[]) {
  return useQuery({
    queryKey: attachmentKeys.folders(scope),
    /**
     * Tải toàn cây trong phạm vi.
     *
     * @param context - Tín hiệu hủy của query.
     * @param context.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Promise danh sách thư mục.
     */
    queryFn: ({ signal }) => attachmentFolderService.listAll(scope, signal),
    enabled,
  });
}
