"use client";

import { useQuery } from "@tanstack/react-query";

import { usePermission } from "@/modules/system/hooks/use-permission";

import { shortLinkKeys } from "../constants/query-keys";
import { SHORT_LINK_PERMISSIONS } from "../permissions/short-link-permission";
import { shortLinkService } from "../services/short-link.service";

/**
 * Lấy danh sách link rút gọn của chính mình phục vụ chọn lựa chọn (không phân trang).
 *
 * @param search - Từ khóa tìm kiếm.
 * @param enabled - Điều kiện kích hoạt ngoài quyền đọc.
 * @returns Truy vấn React Query danh sách link rút gọn cho options.
 */
export function useShortLinkOptions(search = "", enabled = true) {
  const canRead = usePermission(SHORT_LINK_PERMISSIONS.read);
  return useQuery({
    queryKey: shortLinkKeys.options({ search }),
    /**
     * Thực hiện `shortLinkService.listAll` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `shortLinkService.listAll`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    queryFn: ({ signal }) => shortLinkService.listAll({ search, status: ["ACTIVE"] }, signal),
    enabled: enabled && canRead,
  });
}
