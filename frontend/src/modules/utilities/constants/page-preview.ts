/** Kích thước vùng nội dung trình duyệt, không bao gồm viền trang trí của thiết bị. */
export const PAGE_PREVIEW_DEVICES = {
  mobile: { width: 390, height: 844 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1366, height: 900 },
} as const;

/**
 * Tên viewport hỗ trợ trong bộ chọn thiết bị xem trước.
 */
export type PagePreviewDevice = keyof typeof PAGE_PREVIEW_DEVICES;
/**
 * Mã sự kiện trao đổi nháp và trạng thái giữa iframe cùng cửa sổ cha.
 */
export const PAGE_PREVIEW_MESSAGE = {
  ready: "page-preview:ready",
  update: "page-preview:update",
  state: "page-preview:state",
  close: "page-preview:close",
} as const;
