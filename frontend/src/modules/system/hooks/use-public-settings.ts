"use client";

import { useQuery } from "@tanstack/react-query";

import { settingKeys } from "../constants/query-keys";
import { settingService } from "../services/setting.service";
import type { PublicSettings } from "../types/setting.types";

/**
 * Hook lấy cấu hình công khai của hệ thống (bật/tắt Google/GitHub login...).
 *
 * @returns Query kết quả cấu hình công khai.
 */
export function usePublicSettings() {
  return useQuery<PublicSettings>({
    queryKey: settingKeys.public(),
    /**
     * Thực hiện `settingService.getPublicSettings` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `settingService.getPublicSettings`; lỗi API được chuyển tới cơ chế xử
     * lý lỗi của React Query.
     */
    queryFn: ({ signal }) => settingService.getPublicSettings(signal),
    staleTime: 5 * 60 * 1000,
  });
}
