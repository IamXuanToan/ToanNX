/**
 * Tách danh sách thẻ theo dấu phẩy/xuống dòng, loại khoảng trắng và phần tử rỗng.
 *
 * @param raw - Nội dung được nhập hoặc dán.
 * @returns Các thẻ chưa chuẩn hóa nghiệp vụ.
 */
export function splitTags(raw: string): string[] {
  return raw
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Gộp thẻ và bỏ trùng không phân biệt hoa thường, giữ thứ tự ban đầu.
 *
 * @param current - Danh sách hiện tại.
 * @param items - Các thẻ mới.
 * @returns Danh sách không trùng.
 */
export function mergeTags(current: readonly string[], items: string[]): string[] {
  const seen = new Set(current.map((item) => item.toLowerCase()));
  const next = [...current];
  for (const item of items) {
    const key = item.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    next.push(item);
  }
  return next;
}
