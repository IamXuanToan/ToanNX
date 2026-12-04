/** Bảng màu nhãn sản phẩm dùng chung giữa bản nháp và các nút chọn màu của dialog. */
export const AFFILIATE_BADGE_COLOR_PRESETS = [
  { key: "red", bg: "#DC2626", text: "#FFFFFF" },
  { key: "orange", bg: "#F97316", text: "#0F172A" },
  { key: "green", bg: "#10B981", text: "#0F172A" },
  { key: "blue", bg: "#2563EB", text: "#FFFFFF" },
  { key: "purple", bg: "#7C3AED", text: "#FFFFFF" },
  { key: "black", bg: "#18181B", text: "#FFFFFF" },
  { key: "light", bg: "#F1F5F9", text: "#0F172A" },
] as const;

/** Màu nền/chữ mặc định lấy từ cùng bảng màu, tránh lệch giữa thêm mới, sửa và reset. */
export const DEFAULT_AFFILIATE_BADGE_COLORS = AFFILIATE_BADGE_COLOR_PRESETS[0];
