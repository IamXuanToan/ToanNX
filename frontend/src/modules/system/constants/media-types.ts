/** Loại media khớp hợp đồng IMAGE/VIDEO/DOCUMENT của backend. */
export const MEDIA_KINDS = ["IMAGE", "VIDEO", "DOCUMENT"] as const;
/**
 * Cấu trúc dữ liệu `MediaKind` dùng cho `media-types` theo các trường được khai báo.
 */
export type MediaKind = (typeof MEDIA_KINDS)[number];

/** Định dạng đã xác minh theo nội dung, không dựa vào phần đuôi do người upload đặt. */
export const MEDIA_FORMATS: { kind: MediaKind; value: string; label: string }[] = [
  { kind: "IMAGE", value: "image/png", label: "PNG (.png)" },
  { kind: "IMAGE", value: "image/jpeg", label: "JPEG (.jpg, .jpeg)" },
  { kind: "IMAGE", value: "image/webp", label: "WebP (.webp)" },
  { kind: "IMAGE", value: "image/gif", label: "GIF (.gif)" },
  { kind: "IMAGE", value: "image/svg+xml", label: "SVG (.svg)" },
  { kind: "VIDEO", value: "video/mp4", label: "MP4 (.mp4)" },
  { kind: "VIDEO", value: "video/quicktime", label: "MOV (.mov)" },
  { kind: "VIDEO", value: "video/webm", label: "WebM (.webm)" },
  { kind: "DOCUMENT", value: "application/pdf", label: "PDF (.pdf)" },
  {
    kind: "DOCUMENT",
    value: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    label: "Excel (.xlsx)",
  },
  { kind: "DOCUMENT", value: "text/csv", label: "CSV (.csv)" },
  { kind: "DOCUMENT", value: "application/xml", label: "XML (.xml)" },
];

/** Giá trị thuộc tính `accept` của input file theo loại media được nhận. */
const ACCEPT_BY_KIND: Record<MediaKind, string> = {
  IMAGE: "image/*",
  VIDEO: "video/mp4,video/webm,video/quicktime",
  DOCUMENT: "application/pdf,.xlsx,.csv,.xml",
};

/**
 * Dựng giá trị accept của ô chọn file từ các nhóm loại được phép.
 *
 * @param kinds - Loại media nơi dùng nhận.
 * @returns Chuỗi `accept` cho input file (rỗng = mọi loại backend
 * hỗ trợ).
 */
export function acceptAttributeFor(kinds: readonly MediaKind[]) {
  return kinds.map((kind) => ACCEPT_BY_KIND[kind]).join(",") || undefined;
}

/**
 * Kiểm điều kiện `isAcceptedKind` trước khi dùng giá trị hoặc cho phép thao tác `media-types`.
 *
 * @param contentType - MIME đã xác minh.
 * @param kinds - Loại nơi dùng nhận.
 * @returns File thuộc một loại
 * được nhận.
 */
export function isAcceptedKind(contentType: string, kinds: readonly MediaKind[]) {
  return MEDIA_FORMATS.some(
    (format) => format.value === contentType && kinds.includes(format.kind),
  );
}

/**
 * Các mã `media-types` được phép sử dụng: `UNFILED`.
 */
export const UNFILED_FOLDER = "UNFILED";

/**
 * Lấy các định dạng media tương ứng nhóm loại file đã chọn.
 *
 * @param kinds - Loại đang lọc.
 * @returns Chỉ các định dạng tương ứng với loại đã chọn.
 */
export function mediaFormatsFor(kinds: readonly string[]) {
  return MEDIA_FORMATS.filter((format) => !kinds.length || kinds.includes(format.kind));
}

/**
 * Chuẩn hóa danh sách định dạng media và bỏ giá trị không hỗ trợ.
 *
 * @param kinds - Loại mới.
 * @param values - Định dạng cũ.
 * @returns Loại bỏ định dạng không còn tương thích.
 */
export function normalizeMediaFormats(kinds: readonly string[], values: readonly string[]) {
  const allowed = mediaFormatsFor(kinds).map((format) => format.value);
  return values.filter((value) => allowed.includes(value));
}
