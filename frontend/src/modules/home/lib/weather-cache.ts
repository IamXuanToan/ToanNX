import { z } from "zod";
import type { WeatherCacheItem } from "../store/weather-store";

const cacheSchema = z.object({
  timestamp: z.number().nonnegative(),
  queryKey: z.string(),
  data: z.object({
    temperature: z.number().min(-100).max(70),
    feelsLike: z.number(),
    humidity: z.number().min(0).max(100),
    windSpeed: z.number().nonnegative(),
    windGusts: z.number().nonnegative(),
    surfacePressure: z.number().positive(),
    cloudCover: z.number().min(0).max(100),
    visibility: z.number().nonnegative(),
    precipitation: z.number().nonnegative(),
    isDay: z.boolean(),
    weatherCode: z.number().int(),
    conditionKey: z.enum(["clear", "cloudy", "fog", "rain", "storm"]),
    sunrise: z.string().regex(/^\d{2}:\d{2}$/),
    sunset: z.string().regex(/^\d{2}:\d{2}$/),
    moonPhase: z.number().min(0).max(1),
  }),
});
/**
 * Kiểm tra cache public trong localStorage trước khi đưa vào query/widget.
 *
 * @param value - Giá trị chưa tin cậy từ storage hoặc store.
 * @param signature - Chữ ký query hiện tại.
 * @param now - Timestamp hiện tại để loại cache nằm trong tương lai.
 * @returns True khi snapshot có đủ số đo hợp lệ và khớp địa điểm/query.
 */
export function isValidWeatherCache(
  value: unknown,
  signature: string,
  now: number,
): value is WeatherCacheItem {
  const result = cacheSchema.safeParse(value);
  return result.success && result.data.queryKey === signature && result.data.timestamp <= now;
}
