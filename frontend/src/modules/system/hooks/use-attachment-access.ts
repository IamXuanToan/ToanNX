"use client";

import { useQuery } from "@tanstack/react-query";

import { attachmentKeys } from "../constants/query-keys";
import { attachmentService } from "../services/attachment.service";

/**
 * Kiểm quyền mở tệp mỗi lần vào trang; không giữ kết quả cấp quyền trong cache sau khi rời trang.
 *
 * @param id - ID tệp trên URL hiện tại.
 * @returns Query chứa trạng thái cấp quyền và URL API; lỗi được giữ để trang dừng chuyển hướng.
 */
export function useAttachmentAccess(id: string) {
  return useQuery({
    queryKey: attachmentKeys.access(id),
    /**
     * Chuyển tín hiệu hủy qua service để bỏ kết quả của trang đã unmount.
     *
     * @param context - Ngữ cảnh query chứa signal.
     * @param context.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Kết quả kiểm quyền từ endpoint nội dung.
     */
    queryFn: ({ signal }) => attachmentService.checkAccess(id, signal),
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
}
