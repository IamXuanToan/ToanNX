"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { HOME_QUERY_KEYS } from "../../../constants/query-keys";
import {
  WEATHER_LOCATION_STORAGE_KEY,
  type WeatherDetailLocationKey,
} from "../../../constants/weather-config";
import { weatherDetailService } from "../../../services/weather-detail.service";

/**
 * Hook tải chi tiết thời tiết 7 ngày (kèm tỷ lệ mưa) và chỉ số không khí (AQI/UV) cho 4 địa điểm:
 * Đà Nẵng, Ninh Châu (Quảng Trị), Hà Nội và TP. Hồ Chí Minh.
 * Đồng bộ địa điểm Đà Nẵng / Quảng Trị và cache với widget thời tiết trang Home.
 *
 * @returns Trạng thái địa điểm đang chọn, dữ liệu thời tiết/AQI và hàm làm mới.
 */
export function useWeatherDetail() {
  const [location, setLocationState] = useState<WeatherDetailLocationKey>("danang");

  // Khôi phục địa điểm đã chọn từ trang Home (Đà Nẵng / Quảng Trị) sau hydrate
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(WEATHER_LOCATION_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : null;
      if (parsed === "danang" || parsed === "quangtri") {
        let active = true;
        queueMicrotask(() => {
          if (active) setLocationState(parsed);
        });
        return () => {
          active = false;
        };
      }
    } catch {
      // bỏ qua lỗi localStorage hoặc JSON parse
    }
    return undefined;
  }, []);

  /**
   * Cập nhật địa điểm đang xem và lưu đồng bộ cho trang Home nếu là Đà Nẵng hoặc Quảng Trị.
   *
   * @param next - Mã địa điểm mới.
   */
  const setLocation = (next: WeatherDetailLocationKey) => {
    setLocationState(next);
    if (next === "danang" || next === "quangtri") {
      try {
        window.localStorage.setItem(WEATHER_LOCATION_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // bỏ qua
      }
    }
  };

  const query = useQuery({
    queryKey: HOME_QUERY_KEYS.weatherDetail(location),
    /**
     * Gọi service tải dữ liệu dự báo 7 ngày và AQI cho địa điểm đang chọn.
     *
     * @param options - Ngữ cảnh React Query chứa `signal`.
     * @param options.signal - AbortSignal dùng để hủy request khi đổi địa điểm.
     * @returns Ảnh chụp thời tiết 7 ngày và chỉ số AQI/UV.
     */
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      weatherDetailService.fetchDetail(location, signal),
    staleTime: 15 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  return {
    location,
    setLocation,
    data: query.data ?? null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
  };
}
