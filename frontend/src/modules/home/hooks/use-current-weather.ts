"use client";

import { getSyncedNow } from "@/shares/lib/server-time";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { HOME_QUERY_KEYS } from "../constants/query-keys";
import { buildWeatherQuerySignature, WEATHER_CACHE_TTL_MS } from "../constants/weather-config";
import { weatherService } from "../services/weather.service";
import { isValidWeatherCache } from "../lib/weather-cache";
import { useWeatherStore, type LocationKey } from "../store/weather-store";

/**
 * Tải thời tiết bằng React Query, giữ dữ liệu thành công gần nhất khi offline.
 *
 * @param location - Địa điểm của widget; cache/query luôn tách theo địa điểm.
 * @returns Query, snapshot gần nhất và thời điểm lấy để UI phân biệt stale/fallback.
 */
export function useCurrentWeather(location: LocationKey) {
  const client = useQueryClient();
  const [hydrated, setHydrated] = useState<LocationKey | null>(null);
  const signature = buildWeatherQuerySignature(location);
  useEffect(() => {
    void Promise.resolve(useWeatherStore.persist.rehydrate())
      .catch(() => undefined)
      .then(() => {
        const saved = useWeatherStore.getState().cache[location];
        if (isValidWeatherCache(saved, signature, getSyncedNow().getTime())) {
          client.setQueryData(
            HOME_QUERY_KEYS.currentWeather(location),
            { data: saved.data, timestamp: saved.timestamp },
            { updatedAt: saved.timestamp },
          );
        }
        setHydrated(location);
      });
  }, [client, location, signature]);
  const query = useQuery({
    queryKey: HOME_QUERY_KEYS.currentWeather(location),
    enabled: hydrated === location,

    /**
     * Tải dữ liệu thật và chỉ ghi cache khi nguồn trả thành công.
     *
     * @param props - Signal do React Query quản lý.
     * @param props.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Snapshot dữ liệu cùng timestamp thành công.
     */
    queryFn: async ({ signal }) => {
      const data = await weatherService.getCurrent(location, signal);
      const snapshot = { data, timestamp: getSyncedNow().getTime() };
      useWeatherStore.getState().setCachedWeather(location, data, signature);
      return snapshot;
    },
    staleTime: WEATHER_CACHE_TTL_MS,
    gcTime: WEATHER_CACHE_TTL_MS * 2,
    retry: false,
    refetchInterval: WEATHER_CACHE_TTL_MS,
    refetchIntervalInBackground: false,
  });
  return { ...query, snapshot: query.data, hydrated: hydrated === location };
}
