/** Vị trí và kích thước popup Góp ý được ghi nhớ riêng trên thiết bị. */
export const FEEDBACK_WIDGET_POSITION_KEY = "feedback_widget_position";
/** Khóa ghi nhớ kích thước popup góp ý trên thiết bị. */
export const FEEDBACK_POPUP_SIZE_KEY = "feedback_popup_size";
/** Kích thước popup mặc định trước khi người dùng kéo cạnh. */
export const FEEDBACK_POPUP_DIMENSIONS = { width: 420, height: 560 } as const;
/** Kích thước tối thiểu, được thu nhỏ thêm khi viewport không đủ chỗ. */
export const FEEDBACK_POPUP_MIN_DIMENSIONS = { width: 320, height: 360 } as const;
