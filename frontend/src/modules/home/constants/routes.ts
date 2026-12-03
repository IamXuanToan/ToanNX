/**
 * @file Đường dẫn nội bộ, bản dịch URL và cấu hình menu của module Home.
 */

/** Segment gốc cho các trang tiện ích cá nhân không index. */
const UTILITIES_VI_SEGMENT = "tien-ich" as const;
const UTILITIES_EN_SEGMENT = "utilities" as const;

/** Route nội bộ của module Home (trang công khai & tiện ích cá nhân). */
export const HOME_ROUTES = {
  home: "/",
  weather: "/utilities/weather",
  goldPrice: "/utilities/gold-price",
  exchangeRates: "/utilities/exchange-rates",
  lunarCalendar: "/utilities/lunar-calendar",
} as const;

/** Pathname theo ngôn ngữ của module Home (gộp vào `routing.pathnames`). */
export const HOME_PATHNAMES = {
  "/": "/",
  "/utilities/weather": {
    vi: `/${UTILITIES_VI_SEGMENT}/thoi-tiet`,
    en: `/${UTILITIES_EN_SEGMENT}/weather`,
  },
  "/utilities/gold-price": {
    vi: `/${UTILITIES_VI_SEGMENT}/gia-vang`,
    en: `/${UTILITIES_EN_SEGMENT}/gold-price`,
  },
  "/utilities/exchange-rates": {
    vi: `/${UTILITIES_VI_SEGMENT}/ty-gia`,
    en: `/${UTILITIES_EN_SEGMENT}/exchange-rates`,
  },
  "/utilities/lunar-calendar": {
    vi: `/${UTILITIES_VI_SEGMENT}/lich-am-duong`,
    en: `/${UTILITIES_EN_SEGMENT}/lunar-calendar`,
  },
} as const;

/** Danh sách mục menu đầu trang trên khu vực công khai (dễ bật/tắt tập trung). */
export const HOME_NAV_ITEMS = [
  { key: "home", href: HOME_ROUTES.home },
  { key: "weather", href: HOME_ROUTES.weather },
  { key: "goldPrice", href: HOME_ROUTES.goldPrice },
  { key: "exchangeRates", href: HOME_ROUTES.exchangeRates },
  { key: "lunarCalendar", href: HOME_ROUTES.lunarCalendar },
] as const;

/** Các đường dẫn cần chặn bot thu thập trong `robots.ts`. */
export const HOME_NOINDEX_DISALLOW_PATHS = [
  `/${UTILITIES_VI_SEGMENT}`,
  `/${UTILITIES_EN_SEGMENT}`,
] as const;
