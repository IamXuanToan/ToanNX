/** Các lý do không thể mở link, dùng chung cho truy vấn và hai giao diện thông báo. */
export const SHORT_LINK_UNAVAILABLE_REASONS = ["not-found", "expired", "busy"] as const;

/** Lý do không khả dụng tương ứng với khóa bản dịch. */
export type ShortLinkUnavailableReason = (typeof SHORT_LINK_UNAVAILABLE_REASONS)[number];
