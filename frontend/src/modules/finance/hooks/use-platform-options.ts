"use client";

import { useQuery } from "@tanstack/react-query";

import { usePermission } from "@/modules/system/hooks/use-permission";

import { financeKeys } from "../constants/query-keys";
import { PLATFORM_PERMISSIONS } from "../permissions/platform-permission";
import { platformService } from "../services/platform.service";

/**
 * Quản lý truy vấn nền tảng thu nhập, cache và trạng thái tải dữ liệu cho giao diện.
 *
 * @param enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác. Mặc định `true`.
 * @returns Mọi nền tảng của mình (ô chọn), đang dùng trước.
 */
export function usePlatformOptions(enabled = true) {
  const canRead = usePermission(PLATFORM_PERMISSIONS.read);
  return useQuery({
    queryKey: financeKeys.platforms.options(),
    /**
     * Thực hiện `platformService.listAll` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `platformService.listAll`; lỗi API được chuyển tới cơ chế xử lý lỗi
     * của React Query.
     */
    queryFn: ({ signal }) => platformService.listAll({ ordering: "name" }, signal),
    enabled: enabled && canRead,
  });
}
