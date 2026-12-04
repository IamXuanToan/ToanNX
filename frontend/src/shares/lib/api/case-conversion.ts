/**
 * Chuyển đổi khóa camelCase ⇄ snake_case giữa FE và Django.
 *
 * Giới hạn có chủ đích:
 * - Chỉ chuyển khóa của plain object (prototype là Object hoặc null) và mảng.
 * - Không động vào File, Blob, FormData, Date, URLSearchParams, Map/Set hay class instance.
 * - Khóa nằm dưới đường dẫn trong `opaqueKeys` (ví dụ dictionary có nghĩa nghiệp vụ)
 *   được giữ nguyên toàn bộ nội dung.
 */

/** Cấu hình nội bộ cho phép giữ nguyên JSON bên dưới các khóa opaque. */
type ConvertOptions = {
  /** Khóa (dạng camelCase hoặc snake_case) mà giá trị của nó được giữ nguyên, không chuyển đổi bên trong. */
  opaqueKeys?: readonly string[];
};

/**
 * Phân biệt object JSON với class instance và các kiểu body đặc biệt.
 *
 * @param value - Giá trị cần kiểm trước khi duyệt khóa.
 * @returns True với object có prototype Object.prototype hoặc null.
 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object") return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Đổi một khóa camelCase sang snake_case.
 *
 * @param key - Khóa camelCase.
 * @returns Khóa snake_case.
 */
export function toSnakeKey(key: string): string {
  return key.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();
}

/**
 * Đổi một khóa snake_case sang camelCase.
 *
 * @param key - Khóa snake_case.
 * @returns Khóa camelCase.
 */
export function toCamelKey(key: string): string {
  return key.replace(/_([a-z0-9])/g, (_, char: string) => char.toUpperCase());
}

/**
 * Kiểm khóa giữ nguyên dữ liệu theo cả cách viết trước và sau chuyển case.
 *
 * @param key - Khóa đầu vào.
 * @param nextKey - Khóa sau khi chuyển case.
 * @param opaqueKeys - Danh sách khóa không chuyển đổi nội dung bên trong.
 * @returns True nếu một trong hai cách viết đã được khai opaque.
 */
function isOpaqueKey(key: string, nextKey: string, opaqueKeys?: readonly string[]): boolean {
  if (!opaqueKeys || opaqueKeys.length === 0) return false;
  return opaqueKeys.includes(key) || opaqueKeys.includes(nextKey);
}

/**
 * Chuyển khóa đệ quy của object JSON/mảng và giữ nguyên giá trị ngoài phạm vi JSON.
 *
 * @param value - Giá trị đầu vào, không bị sửa trực tiếp.
 * @param convert - Hàm chuyển tên từng khóa.
 * @param options - Cấu hình giữ nguyên nội dung opaque.
 * @param options.opaqueKeys - Khóa (dạng camelCase hoặc snake_case) mà giá trị của nó được giữ nguyên, không chuyển đổi bên trong.
 * @returns Cấu trúc mới với khóa đã đổi; opaque và class instance giữ nguyên tham chiếu.
 */
function convertKeys(
  value: unknown,
  convert: (key: string) => string,
  options: ConvertOptions,
): unknown {
  if (Array.isArray(value)) return value.map((item) => convertKeys(item, convert, options));
  if (!isPlainObject(value)) return value;
  // fromEntries tạo own property, không kích hoạt setter __proto__ như gán vào object rỗng.
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => {
      const nextKey = convert(key);
      return [
        nextKey,
        isOpaqueKey(key, nextKey, options.opaqueKeys) ? item : convertKeys(item, convert, options),
      ];
    }),
  );
}

/**
 * Chuyển payload gửi đi sang snake_case.
 *
 * @param value - Payload camelCase.
 * @param options - Tùy chọn giữ nguyên khóa opaque.
 * @param options.opaqueKeys - Khóa (dạng camelCase hoặc snake_case) mà giá trị của nó được giữ nguyên, không chuyển đổi bên trong.
 * @returns Payload snake_case.
 */
export function keysToSnake<T = unknown>(value: unknown, options: ConvertOptions = {}): T {
  return convertKeys(value, toSnakeKey, options) as T;
}

/**
 * Chuyển dữ liệu nhận về sang camelCase.
 *
 * @param value - Dữ liệu snake_case.
 * @param options - Tùy chọn giữ nguyên khóa opaque.
 * @param options.opaqueKeys - Khóa (dạng camelCase hoặc snake_case) mà giá trị của nó được giữ nguyên, không chuyển đổi bên trong.
 * @returns Dữ liệu camelCase.
 */
export function keysToCamel<T = unknown>(value: unknown, options: ConvertOptions = {}): T {
  return convertKeys(value, toCamelKey, options) as T;
}
