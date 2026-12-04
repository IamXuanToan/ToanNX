import { DEFAULT_TIMEZONE } from "@/shares/constants/locale";

import type { LocationKey, WeatherData } from "../store/weather-store";

/** Khóa lưu vị trí trong LocalStorage. */
export const WEATHER_LOCATION_STORAGE_KEY = "home_location";
/** Khóa lưu cache thời tiết trong LocalStorage. */
export const WEATHER_CACHE_STORAGE_KEY = "home_weather_cache";

/** Thời gian sống cache thời tiết (15 phút). */
export const WEATHER_CACHE_TTL_MS = 15 * 60_000;

/** Danh sách trường truy vấn Open-Meteo dùng để gắn khóa phiên bản cache theo tham số. */
export const WEATHER_QUERY_CURRENT_FIELDS =
  "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_gusts_10m";
/** Danh sách trường dữ liệu theo ngày truy vấn từ Open-Meteo (bình minh, hoàng hôn). */
export const WEATHER_QUERY_DAILY_FIELDS = "sunrise,sunset";

/**
 * Tạo chữ ký truy vấn Open-Meteo dùng chung giữa Home và trang Thời tiết
 * để hai trang ánh xạ cùng một bản ghi cache trong `useWeatherStore`.
 *
 * @param locationKey - Mã địa điểm (`danang` | `quangtri`).
 * @returns Chuỗi chữ ký cache theo tọa độ và trường truy vấn.
 */
export function buildWeatherQuerySignature(locationKey: LocationKey): string {
  const loc = WEATHER_LOCATIONS[locationKey];
  return `${loc.lat}:${loc.lon}:${WEATHER_QUERY_CURRENT_FIELDS}:${WEATHER_QUERY_DAILY_FIELDS}:${DEFAULT_TIMEZONE}`;
}

/** Các khóa cache thời tiết cũ cần dọn khi khởi tạo widget. */
export const LEGACY_WEATHER_CACHE_KEYS = [
  "home_weather_cache_danang",
  "home_weather_cache_quangtri",
] as const;

/** Mã địa điểm hỗ trợ trên trang chi tiết Thời tiết. */
export type WeatherDetailLocationKey = LocationKey | "hanoi" | "hochiminh";

/** Tọa độ địa điểm hỗ trợ hiển thị trên widget thời tiết trang chủ. */
export const WEATHER_LOCATIONS: Record<LocationKey, { name: string; lat: number; lon: number }> = {
  danang: {
    name: "Đà Nẵng",
    lat: 16.0767,
    lon: 108.2228,
  },
  quangtri: {
    // Thế Lộc, Tân Ninh, Ninh Châu, Quảng Trị (Quảng Ninh, Quảng Bình cũ)
    name: "Quảng Trị",
    lat: 17.3344,
    lon: 106.6781,
  },
};

/** Tọa độ 4 địa điểm hỗ trợ trên trang chi tiết Thời tiết & AQI. */
export const WEATHER_DETAIL_LOCATIONS: Record<
  WeatherDetailLocationKey,
  { name: string; lat: number; lon: number }
> = {
  ...WEATHER_LOCATIONS,
  hanoi: {
    name: "Hà Nội",
    lat: 21.0285,
    lon: 105.8542,
  },
  hochiminh: {
    name: "TP. Hồ Chí Minh",
    lat: 10.7769,
    lon: 106.7009,
  },
};

/** Dữ liệu thời tiết dự phòng khi chưa tải được Open-Meteo hoặc ngoại tuyến. */
export const DEFAULT_WEATHER_FALLBACK: Record<LocationKey, WeatherData> = {
  danang: {
    temperature: 28,
    feelsLike: 31,
    humidity: 74,
    windSpeed: 12,
    windGusts: 20,
    surfacePressure: 1014,
    cloudCover: 25,
    visibility: 10000,
    precipitation: 0,
    isDay: true,
    weatherCode: 1,
    conditionKey: "clear",
    sunrise: "05:50",
    sunset: "17:15",
    moonPhase: 0.25,
  },
  quangtri: {
    temperature: 27,
    feelsLike: 30,
    humidity: 78,
    windSpeed: 10,
    windGusts: 18,
    surfacePressure: 1013,
    cloudCover: 55,
    visibility: 9000,
    precipitation: 0,
    isDay: true,
    weatherCode: 3,
    conditionKey: "cloudy",
    sunrise: "05:52",
    sunset: "17:16",
    moonPhase: 0.25,
  },
};
