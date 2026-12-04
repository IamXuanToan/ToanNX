import { z } from "zod";
import { DEFAULT_TIMEZONE } from "@/shares/constants/locale";
import { safeFetch } from "@/shares/lib/api/safe-fetch";
import { HOME_EXTERNAL_APIS } from "../constants/api-endpoints";
import {
  WEATHER_LOCATIONS,
  WEATHER_QUERY_CURRENT_FIELDS,
  WEATHER_QUERY_DAILY_FIELDS,
} from "../constants/weather-config";
import { detectWeatherCondition } from "../lib/weather-detection";
import {
  calculateAstronomicalMoonPhase,
  type LocationKey,
  type WeatherData,
} from "../store/weather-store";

const forecastSchema = z.object({
  current: z.object({
    temperature_2m: z.number().min(-100).max(70),
    apparent_temperature: z.number(),
    relative_humidity_2m: z.number().min(0).max(100),
    is_day: z.union([z.literal(0), z.literal(1)]),
    precipitation: z.number().nonnegative(),
    weather_code: z.number().int(),
    cloud_cover: z.number().min(0).max(100),
    surface_pressure: z.number().positive(),
    wind_speed_10m: z.number().nonnegative(),
    wind_gusts_10m: z.number().nonnegative(),
  }),
  daily: z.object({
    sunrise: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)).min(1),
    sunset: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)).min(1),
  }),
});

/** Adapter Open-Meteo phía trình duyệt, không qua DB hoặc function backend. */
export const weatherService = {
  /**
   * Tải và kiểm tra dữ liệu quan trắc; không thay lỗi bằng số dự phòng.
   *
   * @param location - Địa điểm được hệ thống cho phép.
   * @param signal - Tín hiệu hủy do React Query quản lý.
   * @returns Dữ liệu thời tiết thật đã chuẩn hóa.
   * @throws Error Khi nguồn lỗi HTTP, quá 5 giây, bị hủy hoặc dữ liệu không hợp lệ.
   */
  async getCurrent(location: LocationKey, signal: AbortSignal): Promise<WeatherData> {
    const loc = WEATHER_LOCATIONS[location];
    const params = new URLSearchParams({
      latitude: String(loc.lat),
      longitude: String(loc.lon),
      current: WEATHER_QUERY_CURRENT_FIELDS,
      daily: WEATHER_QUERY_DAILY_FIELDS,
      timezone: DEFAULT_TIMEZONE,
    });
    const response = await safeFetch(`${HOME_EXTERNAL_APIS.openMeteoForecast}?${params}`, {
      signal,
    });
    if (!response.ok) throw new Error(`Weather HTTP ${response.status}`);
    const { current: cur, daily } = forecastSchema.parse(await response.json());
    return {
      temperature: Math.round(cur.temperature_2m),
      feelsLike: Math.round(cur.apparent_temperature),
      humidity: cur.relative_humidity_2m,
      windSpeed: Math.round(cur.wind_speed_10m),
      windGusts: Math.round(cur.wind_gusts_10m),
      surfacePressure: Math.round(cur.surface_pressure),
      cloudCover: cur.cloud_cover,
      visibility: 10000,
      precipitation: cur.precipitation,
      isDay: cur.is_day === 1,
      weatherCode: cur.weather_code,
      conditionKey: detectWeatherCondition(
        cur.weather_code,
        cur.wind_gusts_10m,
        cur.wind_speed_10m,
        cur.surface_pressure,
        cur.precipitation,
      ),
      sunrise: daily.sunrise[0].split("T")[1],
      sunset: daily.sunset[0].split("T")[1],
      moonPhase: calculateAstronomicalMoonPhase(),
    };
  },
};
