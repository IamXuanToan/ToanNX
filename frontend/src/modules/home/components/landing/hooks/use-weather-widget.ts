"use client";

import { getSyncedNow } from "@/shares/lib/server-time";
import { useEffect, useState } from "react";
import { useStoredPreference } from "@/shares/hooks/use-stored-preference";
import {
  DEFAULT_WEATHER_FALLBACK,
  WEATHER_CACHE_TTL_MS,
  WEATHER_LOCATION_STORAGE_KEY,
} from "../../../constants/weather-config";
import { useCurrentWeather } from "../../../hooks/use-current-weather";
import { detectRainIntensity, isDaytimeBySchedule } from "../../../lib/weather-detection";
import type { LocationKey } from "../../../store/weather-store";
import type { RainIntensityType, WeatherEffectType } from "../../../types/scene.types";

/** Snapshot điều khiển cảnh, tách khỏi các số đo thời tiết quan trắc. */
export interface WeatherInfo {
  effect: WeatherEffectType;
  temperature: number;
  isDay: boolean;
  windSpeed: number;
  rainIntensity: RainIntensityType;
  suggestedTrack: "lofi" | "rain" | "storm" | "ocean";
  sunrise?: string;
  sunset?: string;
  moonPhase?: number;
}
/** Props điều phối widget và cảnh; isDay chỉ định màu, không sửa dữ liệu quan trắc. */
export interface UseWeatherWidgetProps {
  onWeatherChange: (info: WeatherInfo) => void;
  isDay?: boolean;
}
/**
 * Kiểm tra lựa chọn địa điểm lưu trên thiết bị.
 *
 * @param value - Dữ liệu chưa tin cậy từ storage.
 * @returns True khi là địa điểm có trong danh sách cho phép.
 */
function isLocationKey(value: unknown): value is LocationKey {
  return value === "danang" || value === "quangtri";
}
/**
 * Quản lý mô phỏng và dữ liệu thật độc lập, giữ last-good khi nguồn lỗi.
 *
 * @param props - Callback cập nhật cảnh và palette hiển thị.
 * @param props.onWeatherChange - Callback cho tương tác `onWeatherChange`, do component cha cung cấp.
 * @param props.isDay - Cờ điều kiện ban ngày của hiệu ứng thời tiết. Mặc định `true`.
 * @returns Dữ liệu, trạng thái nguồn, lựa chọn cảnh và handler có cooldown.
 */
export function useWeatherWidget({ onWeatherChange, isDay = true }: UseWeatherWidgetProps) {
  const [selectedLocation, setSelectedLocation] = useStoredPreference(
    WEATHER_LOCATION_STORAGE_KEY,
    "danang",
    isLocationKey,
  );
  const query = useCurrentWeather(selectedLocation);
  const [selectedEffect, setSelectedEffect] = useState<WeatherEffectType>("auto");
  const [rainOverride, setRainIntensity] = useState<RainIntensityType | null>(null);
  const [windMultiplier, setWindMultiplier] = useState(1);
  const [lastRefresh, setLastRefresh] = useState(0);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setNow(getSyncedNow().getTime()), 1000);
    return () => clearInterval(id);
  }, []);
  const weatherData = query.snapshot?.data ?? DEFAULT_WEATHER_FALLBACK[selectedLocation];
  const observedIsDay = now
    ? isDaytimeBySchedule(weatherData.sunrise, weatherData.sunset)
    : weatherData.isDay;
  const effectiveIsDay =
    selectedEffect === "night" ? false : selectedEffect === "sunny" ? true : observedIsDay;
  const effect =
    selectedEffect !== "auto"
      ? selectedEffect
      : ["rain", "storm", "fog"].includes(weatherData.conditionKey)
        ? (weatherData.conditionKey as WeatherEffectType)
        : observedIsDay
          ? "sunny"
          : "night";
  const rainIntensity =
    rainOverride ??
    detectRainIntensity(
      weatherData.weatherCode,
      weatherData.precipitation,
      weatherData.conditionKey,
    );
  const suggestedTrack =
    effect === "rain"
      ? "rain"
      : effect === "storm"
        ? "storm"
        : effect === "night" || effect === "fog"
          ? "ocean"
          : "lofi";
  const isUpdating = query.isFetching;
  const refreshDisabled = isUpdating || (lastRefresh > 0 && (!now || now - lastRefresh < 30_000));
  const sourceStatus: "loading" | "fallback" | "stale" | "live" = !query.snapshot
    ? query.isPending
      ? "loading"
      : "fallback"
    : query.isError || (now > 0 && now - query.snapshot.timestamp >= WEATHER_CACHE_TTL_MS)
      ? "stale"
      : "live";
  useEffect(() => {
    onWeatherChange({
      effect,
      temperature: weatherData.temperature,
      isDay: effectiveIsDay,
      windSpeed: Math.round(weatherData.windSpeed * windMultiplier),
      rainIntensity,
      suggestedTrack,
      sunrise: weatherData.sunrise,
      sunset: weatherData.sunset,
      moonPhase: weatherData.moonPhase,
    });
  }, [
    effect,
    weatherData,
    effectiveIsDay,
    windMultiplier,
    rainIntensity,
    suggestedTrack,
    onWeatherChange,
  ]);
  /** Làm mới thủ công tối đa một lần/30 giây, không xóa dữ liệu gần nhất. */
  const handleReload = () => {
    if (!refreshDisabled) {
      setLastRefresh(getSyncedNow().getTime());
      void query.refetch();
    }
  };
  /**
   * Đổi địa điểm, không dùng số đo của nơi cũ cho nơi mới.
   *
   * @param location - Địa điểm đã kiểm tra từ danh sách lựa chọn.
   */
  const handleLocationChange = (location: LocationKey) => {
    setSelectedLocation(location);
    setRainIntensity(null);
  };
  /** Tăng gió của mô phỏng, không sửa số đo hiển thị. */
  const toggleWind = () => setWindMultiplier((previous) => (previous >= 2 ? 1 : previous + 0.6));
  return {
    selectedLocation,
    weatherData,
    selectedEffect,
    rainIntensity,
    windMultiplier,
    isUpdating,
    isDay,
    effectiveIsDay: observedIsDay,
    sourceStatus,
    fetchedAt: query.snapshot?.timestamp,
    refreshDisabled,
    isRainActive: effect === "rain" || effect === "storm",
    isStormActive: weatherData.conditionKey === "storm" && !!query.snapshot,
    handleLocationChange,
    handleReload,
    setSelectedEffect,
    setRainIntensity,
    toggleWind,
  };
}
