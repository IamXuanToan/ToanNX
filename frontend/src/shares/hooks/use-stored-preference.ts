"use client";
import { useSyncExternalStore } from "react";
const EVENT = "stored-preference-change";
const memory = new Map<string, string>();
/**
 * Cấu hình UI theo key: an toàn SSR, đồng bộ giữa các bảng/tab, không chứa dữ liệu cá nhân.
 *
 * @param key - Khóa dữ liệu hoặc cấu hình cần đọc.
 * @param fallback - Giá trị hiển thị dự phòng khi nguồn thiếu hoặc không hợp lệ.
 * @param valid - Hàm kiểm giá trị lưu trữ có đáp ứng contract của tùy chọn.
 * @returns Trạng thái và các thao tác `stored-preference`, gồm `0`, `1`, `length`, `toString`,
 * `toLocaleString`, `concat`, `join`, `slice`, `indexOf`, `lastIndexOf`, `every`, `some`, `forEach`,
 * `map`, `filter`, `reduce`, `reduceRight`, `find`, `findIndex`, `entries`, `keys`, `values`, `includes`,
 * `flatMap`, `flat`.
 */
export function useStoredPreference<T>(
  key: string,
  fallback: T,
  valid: (value: unknown) => value is T,
) {
  const raw = useSyncExternalStore(
    (notify) => {
      window.addEventListener("storage", notify);
      window.addEventListener(EVENT, notify);
      return () => {
        window.removeEventListener("storage", notify);
        window.removeEventListener(EVENT, notify);
      };
    },
    () => {
      try {
        return localStorage.getItem(key) ?? memory.get(key) ?? null;
      } catch {
        return memory.get(key) ?? null;
      }
    },
    () => null,
  );
  let value = fallback;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (valid(parsed)) value = parsed;
  } catch {
    /* Dữ liệu lưu cũ/hỏng: dùng cấu hình mặc định. */
  }
  /**
   * Cập nhật dữ liệu bản ghi theo định danh.
   *
   * @param next - Giá trị kế tiếp cần áp dụng vào trạng thái hiện tại.
   */
  const update = (next: T) => {
    const raw = JSON.stringify(next);
    try {
      localStorage.setItem(key, raw);
      memory.delete(key);
    } catch {
      memory.set(key, raw); /* Storage bị chặn, vẫn giữ cấu hình trong bộ nhớ phiên. */
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return [value, update] as const;
}
