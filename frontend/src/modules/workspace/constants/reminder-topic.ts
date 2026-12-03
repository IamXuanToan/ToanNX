/** Bảng màu gợi ý của chủ đề nhắc việc, dùng chung cho editor và giá trị mặc định. */
export const REMINDER_TOPIC_COLORS = [
  "#2563EB",
  "#D97706",
  "#475569",
  "#EC4899",
  "#8B5CF6",
  "#16A34A",
  "#059669",
  "#DC2626",
] as const;

/** Màu mặc định theo palette, giữ nguyên khi mở thêm mới hoặc hủy sửa. */
export const DEFAULT_TOPIC_COLOR = REMINDER_TOPIC_COLORS[0];
