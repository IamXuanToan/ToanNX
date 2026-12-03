/** Khóa React Query của module Home (tránh viết chuỗi thô trong hook/component). */
export const HOME_QUERY_KEYS = {
  /**
   * Dựng khóa React Query `currentWeather` để phân biệt phạm vi và tham số truy vấn.
   *
   * @param locationKey - Khóa định danh vị trí địa lý trong cache/truy vấn thời tiết.
   * @returns Tuple khóa truy vấn giữ literal type, gồm scope tài nguyên và các tham số dùng để phân biệt
   * cache.
   */
  currentWeather: (locationKey: string) => ["home", "current-weather", locationKey] as const,
  publicExchangeRates: ["home", "public-exchange-rates"] as const,
  frankfurterRates: ["home", "frankfurter-rates"] as const,
  goldAndCrypto: ["home", "gold-and-crypto"] as const,
  /**
   * Dựng khóa React Query `weatherDetail` để phân biệt phạm vi và tham số truy vấn.
   *
   * @param locationKey - Khóa định danh vị trí địa lý trong cache/truy vấn thời tiết.
   * @returns Tuple khóa truy vấn giữ literal type, gồm scope tài nguyên và các tham số dùng để phân biệt
   * cache.
   */
  weatherDetail: (locationKey: string) => ["home", "weather-detail", locationKey] as const,
  /**
   * Dựng khóa React Query `lunarDay` để phân biệt phạm vi và tham số truy vấn.
   *
   * @param isoDate - Ngày theo định dạng ISO dùng khi tra lịch.
   * @returns Tuple khóa truy vấn giữ literal type, gồm scope tài nguyên và các tham số dùng để phân biệt
   * cache.
   */
  lunarDay: (isoDate: string) => ["home", "lunar-day", isoDate] as const,
} as const;
