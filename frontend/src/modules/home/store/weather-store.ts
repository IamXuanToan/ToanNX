import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { getSyncedNow } from "@/shares/lib/server-time";

import { WEATHER_CACHE_STORAGE_KEY, WEATHER_CACHE_TTL_MS } from "../constants/weather-config";

/**
 * Các giá trị hợp lệ của `weather-store`: `danang`, `quangtri`.
 */
export type LocationKey = "danang" | "quangtri";

/**
 * Dữ liệu gồm `temperature`, `feelsLike`, `humidity`, `windSpeed`, `windGusts`, `surfacePressure`, `cloudCover`, `visibility`, `precipitation`, `isDay`, `weatherCode`, `conditionKey`, `sunrise`, `sunset`, `moonPhase`, dùng trong phần xử lý tương ứng của module.
 */
export interface WeatherData {
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  windGusts: number;
  surfacePressure: number;
  cloudCover: number;
  visibility: number;
  precipitation: number;
  isDay: boolean;
  weatherCode: number;
  conditionKey: "clear" | "cloudy" | "fog" | "rain" | "storm";
  sunrise?: string;
  sunset?: string;
  moonPhase?: number;
}

/**
 * Dữ liệu gồm `phase`, `nameVi`, `nameEn`, `illumination`, dùng trong phần xử lý tương ứng của module.
 */
export interface MoonPhaseInfo {
  phase: number;
  nameVi: string;
  nameEn: string;
  illumination: number;
}

/**
 * Thuật toán tính toán pha mặt trăng thiên văn (Meeus algorithm):
 * Chu kỳ tuần trăng bình quân: 29.53058867 ngày.
 * Pha từ 0.0 đến 1.0 (0.0: Trăng mới, 0.25: Trăng bán nguyệt đầu tháng, 0.50: Trăng rằm tròn, 0.75: Trăng bán nguyệt cuối tháng).
 *
 * @param date - Ngày hoặc mốc thời gian cần xử lý. Mặc định `getSyncedNow()`.
 * @returns Pha Mặt Trăng tại ngày tham chiếu theo thuật toán của widget thời tiết.
 */
export function calculateAstronomicalMoonPhase(date: Date = getSyncedNow()): number {
  const KNOWN_NEW_MOON = 947182440000; // Jan 6, 2000, 18:14 UTC
  const SYNODIC_MONTH = 29.53058867 * 86400 * 1000;
  const diff = date.getTime() - KNOWN_NEW_MOON;
  const phase = (diff % SYNODIC_MONTH) / SYNODIC_MONTH;
  return phase < 0 ? phase + 1 : phase;
}

/**
 * Lấy tên gọi và tỷ lệ chiếu sáng (%) của mặt trăng theo pha
 *
 * @param phase - Pha Mặt Trăng dùng để phân giải thông tin hiển thị.
 * @returns Thông tin pha trăng gồm phase, tên tiếng Việt/Anh và tỷ lệ chiếu sáng illumination.
 */
export function getMoonPhaseDetails(phase: number): MoonPhaseInfo {
  const p = ((phase % 1) + 1) % 1;
  const illumination = Math.round(((1 - Math.cos(p * Math.PI * 2)) / 2) * 100);

  if (p < 0.03 || p >= 0.97) {
    return { phase: p, nameVi: "Trăng non (Mới)", nameEn: "New Moon", illumination };
  }
  if (p < 0.22) {
    return {
      phase: p,
      nameVi: "Trăng lưỡi liềm đầu tháng",
      nameEn: "Waxing Crescent",
      illumination,
    };
  }
  if (p <= 0.28) {
    return {
      phase: p,
      nameVi: "Trăng bán nguyệt đầu tháng",
      nameEn: "First Quarter",
      illumination,
    };
  }
  if (p < 0.47) {
    return { phase: p, nameVi: "Trăng khuyết đầu tháng", nameEn: "Waxing Gibbous", illumination };
  }
  if (p <= 0.53) {
    return { phase: p, nameVi: "Trăng tròn (Trăng rằm)", nameEn: "Full Moon", illumination };
  }
  if (p < 0.72) {
    return { phase: p, nameVi: "Trăng khuyết cuối tháng", nameEn: "Waning Gibbous", illumination };
  }
  if (p <= 0.78) {
    return {
      phase: p,
      nameVi: "Trăng bán nguyệt cuối tháng",
      nameEn: "Last Quarter",
      illumination,
    };
  }
  return {
    phase: p,
    nameVi: "Trăng lưỡi liềm cuối tháng",
    nameEn: "Waning Crescent",
    illumination,
  };
}

/**
 * Dữ liệu gồm `data`, `timestamp`, `queryKey`, dùng trong phần xử lý tương ứng của module.
 */
export interface WeatherCacheItem {
  data: WeatherData;
  timestamp: number;
  queryKey?: string;
}

/**
 * Dữ liệu gồm `cache`, `isUpdating`, `setCachedWeather`, `getCachedWeather`, `setIsUpdating`, `clearCache`, dùng trong phần xử lý tương ứng của module.
 */
interface WeatherStoreState {
  cache: Partial<Record<LocationKey, WeatherCacheItem>>;
  isUpdating: boolean;
  setCachedWeather: (location: LocationKey, data: WeatherData, queryKey?: string) => void;
  getCachedWeather: (
    location: LocationKey,
    queryKey?: string,
    maxAgeMs?: number,
  ) => WeatherData | null;
  setIsUpdating: (isUpdating: boolean) => void;
  clearCache: (location?: LocationKey) => void;
}

/**
 * Khoảng thời gian `CACHE_TTL_MS` tính bằng mili giây cho `weather-store`.
 */
export const CACHE_TTL_MS = WEATHER_CACHE_TTL_MS;

const noopStorage = {
  /**
   * Đọc giá trị theo khóa từ storage được sử dụng.
   *
   * @returns null để storage adapter xử lý như chưa có dữ liệu.
   */
  getItem: () => null,
  /**
   * Ghi giá trị theo khóa vào storage được sử dụng.
   */
  setItem: () => undefined,
  /**
   * Xóa giá trị theo khóa khỏi storage được sử dụng.
   */
  removeItem: () => undefined,
};

/**
 * Zustand store lưu trữ dữ liệu thời tiết qua `persist` (`localStorage`, TTL 15 phút).
 * Dùng `skipHydration` để HTML SSR/client pass đầu tiên đồng bộ hoàn toàn trước khi đọc LocalStorage.
 */
export const useWeatherStore = create<WeatherStoreState>()(
  persist(
    (set, get) => ({
      cache: {},
      isUpdating: false,
      /**
       * Cập nhật dữ liệu thời tiết đã cache cho `weather-store`.
       *
       * @param location - Vị trí địa lý dùng khi tra hoặc lưu dữ liệu thời tiết.
       * @param data - Dữ liệu đã được caller hoặc request cung cấp.
       * @param queryKey - Khóa truy vấn React Query cần đối chiếu hoặc làm mới.
       * @returns Giá trị trả về của cập nhật store sau khi ghi dữ liệu thời tiết vào cache.
       */
      setCachedWeather: (location, data, queryKey) =>
        set((state) => ({
          cache: {
            ...state.cache,
            [location]: {
              data,
              timestamp: getSyncedNow().getTime(),
              queryKey,
            },
          },
        })),
      /**
       * Đọc dữ liệu `getCachedWeather` phục vụ hiển thị hoặc thao tác `weather-store`.
       *
       * @param location - Vị trí địa lý dùng khi tra hoặc lưu dữ liệu thời tiết.
       * @param queryKey - Khóa truy vấn React Query cần đối chiếu hoặc làm mới.
       * @param maxAgeMs - Thời gian cache tối đa được chấp nhận, tính bằng mili giây. Mặc định
       * `CACHE_TTL_MS`.
       * @returns WeatherData còn trong hạn cache cho vị trí yêu cầu, hoặc null khi thiếu/hết hạn.
       */
      getCachedWeather: (location, queryKey, maxAgeMs = CACHE_TTL_MS) => {
        const item = get().cache[location];
        if (!item) return null;
        if (queryKey && item.queryKey !== queryKey) return null;
        if (getSyncedNow().getTime() - item.timestamp < maxAgeMs) {
          return item.data;
        }
        return null;
      },
      /**
       * Cập nhật trạng thái đang cập nhật cho `weather-store`.
       *
       * @param isUpdating - Trạng thái đang cập nhật dữ liệu.
       * @returns Giá trị trả về của cập nhật cờ đang tải trong weather store.
       */
      setIsUpdating: (isUpdating) => set({ isUpdating }),
      /**
       * Xóa trạng thái dữ liệu cache cho `weather-store`.
       *
       * @param location - Vị trí địa lý dùng khi tra hoặc lưu dữ liệu thời tiết.
       * @returns Giá trị trả về của thao tác xóa cache thời tiết theo phạm vi vị trí yêu cầu.
       */
      clearCache: (location) =>
        set((state) => {
          if (location) {
            const next = { ...state.cache };
            delete next[location];
            return { cache: next };
          }
          return { cache: {} };
        }),
    }),
    {
      name: WEATHER_CACHE_STORAGE_KEY,
      storage: createJSONStorage(() =>
        typeof window === "undefined" ? noopStorage : window.localStorage,
      ),
      /**
       * Chọn phần trạng thái được phép lưu vào storage, bỏ phần chỉ dùng trong phiên.
       *
       * @param state - Trạng thái nguồn cần chọn phần dữ liệu hoặc biểu diễn kết quả.
       * @returns Object chỉ chứa cache thời tiết để persist; bỏ các hàm và trạng thái tạm của store.
       */
      partialize: (state) => ({ cache: state.cache }),
      skipHydration: true,
    },
  ),
);
