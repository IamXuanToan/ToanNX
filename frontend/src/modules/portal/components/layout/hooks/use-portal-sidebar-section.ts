"use client";

import { useCallback, useId, useSyncExternalStore } from "react";

import { PORTAL_SIDEBAR_COLLAPSED_KEY } from "../../../constants/navigation";

const SIDEBAR_CHANGE_EVENT = "portal-sidebar-sections-change";

/**
 * Đọc tập mục sidebar thu gọn từ giá trị storage đã lưu.
 *
 * @param raw - Giá trị thô trước khi chuẩn hóa.
 * @returns Set các khóa nhóm dạng chuỗi trong JSON đã lưu; Set rỗng khi chuỗi trống, JSON lỗi hoặc dữ liệu không phải mảng.
 */
function parseCollapsedSet(raw: string): Set<string> {
  if (!raw) return new Set();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === "string"));
  } catch {
    return new Set();
  }
}

/**
 * Đọc snapshot bố cục trang hiện tại để đồng bộ với React.
 *
 * @returns Giá trị localStorage của khóa trạng thái sidebar; chuỗi rỗng nếu chưa có hoặc không đọc được storage.
 */
function getSnapshot(): string {
  try {
    return window.localStorage.getItem(PORTAL_SIDEBAR_COLLAPSED_KEY) ?? "";
  } catch {
    return "";
  }
}

/**
 * Cung cấp snapshot dự phòng ổn định khi khởi tạo ở server.
 *
 * @returns Chuỗi rỗng ổn định dùng làm snapshot phía server.
 */
function getServerSnapshot(): string {
  return "";
}

/**
 * Đăng ký theo dõi nguồn trạng thái và trả hàm hủy theo dõi.
 *
 * @param onStoreChange - Callback được caller cung cấp cho sự kiện `onStoreChange`.
 * @returns Hàm cleanup để hủy đăng ký sự kiện hoặc nguồn trạng thái đã theo dõi.
 */
function subscribe(onStoreChange: () => void): () => void {
  /**
   * Đọc lại trạng thái khi dữ liệu storage liên quan thay đổi.
   *
   * @param event - Sự kiện tương tác cần xử lý.
   */
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === PORTAL_SIDEBAR_COLLAPSED_KEY) {
      onStoreChange();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(SIDEBAR_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(SIDEBAR_CHANGE_EVENT, onStoreChange);
  };
}

/**
 * Ghi trạng thái thu gọn sidebar và phát tín hiệu đồng bộ giữa các nơi dùng.
 *
 * @param sectionKey - Khóa nhóm sidebar hoặc mục cấu hình đang được xử lý.
 * @param collapsed - Trạng thái thu gọn cần lưu cho nhóm sidebar.
 */
function writeCollapsedState(sectionKey: string, collapsed: boolean) {
  try {
    const current = parseCollapsedSet(getSnapshot());
    if (collapsed) current.add(sectionKey);
    else current.delete(sectionKey);
    window.localStorage.setItem(PORTAL_SIDEBAR_COLLAPSED_KEY, JSON.stringify([...current]));
    window.dispatchEvent(new Event(SIDEBAR_CHANGE_EVENT));
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage (chế độ ẩn danh nghiêm ngặt)
  }
}

/**
 * Hook quản lý trạng thái đóng/mở theo từng nhóm của Sidebar Portal qua `useSyncExternalStore`
 * (lưu `localStorage`, đồng bộ SSR không lệch hydration), đồng thời giữ nhóm chứa trang đang
 * mở luôn mở để người dùng không mất ngữ cảnh.
 *
 * @param sectionKey - Mã cụm (`workspace`, `utilities`, `finance`).
 * @param hasActive - Cụm có chứa mục đang active hay không.
 * @returns Trạng thái `expanded`, `contentId` và `toggleOpen`.
 */
export function usePortalSidebarSection(sectionKey: string, hasActive: boolean) {
  const rawCollapsed = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const contentId = useId();
  const isCollapsed = parseCollapsedSet(rawCollapsed).has(sectionKey);
  const expanded = !isCollapsed || hasActive;

  /**
   * Đảo trạng thái mở nhóm sidebar và lưu trạng thái thu gọn qua storage cùng sự kiện đồng bộ.
   */
  const toggleOpen = useCallback(() => {
    writeCollapsedState(sectionKey, expanded);
  }, [expanded, sectionKey]);

  return { expanded, contentId, toggleOpen };
}
