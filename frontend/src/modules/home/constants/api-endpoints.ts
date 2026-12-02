/** Endpoint API nội bộ (tương đối `env.apiBasePath`) và nguồn công khai của module Home. */
export const HOME_API_ENDPOINTS = {
  /** Báo lỗi trình duyệt về BE (để ghi log). */
  clientErrors: "/system/health/client-errors",
  /** Bảng tỷ giá công khai Vietcombank qua Redis cache BE (0 query DB). */
  publicExchangeRates: "/system/exchange-rates/public",
} as const;

/** URL API miễn phí, chính thống gọi trực tiếp từ trình duyệt (đều hỗ trợ CORS, không cần key). */
export const HOME_EXTERNAL_APIS = {
  openMeteoForecast: "https://api.open-meteo.com/v1/forecast",
  openMeteoAirQuality: "https://air-quality-api.open-meteo.com/v1/air-quality",
  vangTodayPrices: "https://www.vang.today/api/prices",
  frankfurterLatest: "https://api.frankfurter.dev/v1/latest",
  vietcombankRatesPage: "https://www.vietcombank.com.vn/KHCN/Cong-cu-tien-ich/Ty-gia",
  liuDayApi: "https://liu.com.vn/api/ngay",
} as const;
