/** Các kích thước nút nổi dùng chung cho Trợ lý AI và Góp ý. */
export const FLOATING_LAUNCHER_SIZES = { sm: 40, md: 48, lg: 60 } as const;

/** Mã kích thước nút nổi có thể cấu hình. */
export type FloatingLauncherSize = keyof typeof FLOATING_LAUNCHER_SIZES;

/** Danh sách mã kích thước dẫn xuất từ bảng kích thước dùng chung. */
export const FLOATING_LAUNCHER_SIZE_OPTIONS = Object.keys(
  FLOATING_LAUNCHER_SIZES,
) as FloatingLauncherSize[];

/**
 * Chuẩn hóa mã kích thước từ API, mặc định dùng cỡ vừa.
 *
 * @param value - Giá trị cấu hình chưa được kiểm tra.
 * @returns Mã sm, md hoặc lg hợp lệ.
 */
export function resolveFloatingLauncherSize(value: unknown): FloatingLauncherSize {
  return value === "sm" || value === "md" || value === "lg" ? value : "md";
}
