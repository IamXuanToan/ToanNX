/** Khóa React Query của module Home (tránh viết chuỗi thô trong hook/component). */
export const HOME_QUERY_KEYS = {
  currentWeather: (locationKey: string) => ["home", "current-weather", locationKey] as const,
  publicExchangeRates: ["home", "public-exchange-rates"] as const,
  frankfurterRates: ["home", "frankfurter-rates"] as const,
  goldAndCrypto: ["home", "gold-and-crypto"] as const,
  weatherDetail: (locationKey: string) => ["home", "weather-detail", locationKey] as const,
  lunarDay: (isoDate: string) => ["home", "lunar-day", isoDate] as const,
} as const;
