"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import { type ResolvedPageTheme, resolvePageTheme } from "../lib/page-theme";
import type { PublicPage } from "../types/page.types";

/**
 * Trả hàm cleanup rỗng cho nguồn không cần theo dõi sự kiện.
 *
 * @returns Hàm cleanup rỗng theo contract useSyncExternalStore.
 */
const subscribeNoop = () => () => {};
/**
 * Đọc snapshot hiện tại của nguồn trạng thái phía trình duyệt.
 *
 * @returns Luôn `true` để nhận biết snapshot phía client.
 */
const getClientSnapshot = () => true;
/**
 * Cung cấp snapshot dự phòng ổn định khi khởi tạo ở server.
 *
 * @returns Luôn `false` để nhận biết snapshot phía server.
 */
const getServerSnapshot = () => false;

/**
 * Hook đọc `resolvedTheme` của hệ thống an toàn với SSR/hydration để renderer Page tự cập nhật
 * khi người dùng hoặc hệ điều hành đổi Light/Dark.
 *
 * @param page - Dữ liệu trang công khai.
 * @returns Kết quả phân giải giao diện `ResolvedPageTheme`.
 */
export function useResolvedPageTheme(page: PublicPage): ResolvedPageTheme {
  const { resolvedTheme } = useTheme();
  const isMounted = useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);
  return resolvePageTheme(page, isMounted ? resolvedTheme : undefined);
}
