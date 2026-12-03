/**
 * Danh mục các loại trang tùy chỉnh được hỗ trợ trong hệ thống Template-Based.
 * Giúp tránh sử dụng magic strings và đồng bộ với enum BE `Page.PageType`.
 */
export const PAGE_TYPE = {
  AFFILIATE: "AFFILIATE",
  BIO: "BIO",
  DONATION: "DONATION",
  PRODUCT_CATALOG: "PRODUCT_CATALOG",
  PORTFOLIO: "PORTFOLIO",
  LANDING: "LANDING",
  LEGACY_PAGE: "LEGACY_PAGE",
} as const;

/**
 * Kiểu mã loại trang lấy từ danh mục PAGE_TYPE.
 */
export type PageTypeValue = (typeof PAGE_TYPE)[keyof typeof PAGE_TYPE];

/** Khớp giới hạn nhãn nút trong affiliate_config_validator của backend. */
export const AFFILIATE_BUTTON_LABEL_MAX_LENGTH = 100;

/** Chế độ mở hộp thêm nội dung Affiliate; form tự nhập là mặc định. */
export const QUICK_ADD_MODE = { MANUAL: "manual", QUICK: "quick" } as const;

/** Kiểu chế độ lấy từ cùng danh mục để component và hook không khai union riêng. */
export type QuickAddMode = (typeof QUICK_ADD_MODE)[keyof typeof QUICK_ADD_MODE];

/**
 * Danh mục các loại mẫu template hiển thị trên trang xem trước trực tiếp (Demo Studio).
 */
export const DEMO_TEMPLATE_TYPE = {
  AFFILIATE: "affiliate",
  BIO: "bio",
  DONATION: "donation",
} as const;

/**
 * Kiểu mã template được phép mở trong thư viện demo.
 */
export type DemoTemplateTypeValue = (typeof DEMO_TEMPLATE_TYPE)[keyof typeof DEMO_TEMPLATE_TYPE];

/**
 * Các template có trang demo tương ứng trong module Tiện ích.
 */
export const DEMO_TEMPLATE_TYPES = [
  DEMO_TEMPLATE_TYPE.AFFILIATE,
  DEMO_TEMPLATE_TYPE.BIO,
  DEMO_TEMPLATE_TYPE.DONATION,
] as const;

/**
 * Kiểm tra xem một chuỗi có phải là loại template demo hợp lệ không.
 *
 * @param value - Giá trị cần kiểm tra.
 * @returns True nếu là loại template demo hợp lệ.
 */
export function isDemoTemplateType(value: string): value is DemoTemplateTypeValue {
  return (DEMO_TEMPLATE_TYPES as readonly string[]).includes(value);
}

/**
 * Danh sách các icon gợi ý tiêu chuẩn cho mốc ủng hộ tài chính (Donation Suggested Amounts).
 */
export const DONATION_SUGGESTED_ICONS = [
  { value: "coffee" },
  { value: "utensils" },
  { value: "heart" },
  { value: "sparkles" },
  { value: "beer" },
  { value: "gift" },
  { value: "book" },
  { value: "server" },
  { value: "zap" },
  { value: "smile" },
  { value: "thumbs-up" },
  { value: "award" },
] as const;

/**
 * Tên icon gợi ý cho phương thức nhận đóng góp.
 */
export type DonationSuggestedIconKey = (typeof DONATION_SUGGESTED_ICONS)[number]["value"];

/** Tiền tố khóa lưu bản nháp tạm trang tùy chỉnh trong LocalStorage. */
export const CUSTOM_PAGE_DRAFT_STORAGE_PREFIX = "custom-page-draft:";

/** Mã lỗi xung đột phiên bản chỉnh sửa trang tùy chỉnh từ backend. */
export const PAGE_VERSION_CONFLICT_CODE = "UTILITIES_PAGE_VERSION_CONFLICT";
