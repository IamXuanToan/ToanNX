"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useMediaQuery } from "@/shares/hooks/use-media-query";
import { useStoredPreference } from "@/shares/hooks/use-stored-preference";
import { SCENE_CONFIG } from "../../../constants/scene-config";
import type { SceneQuality } from "../../../types/scene.types";

import { DEFAULT_WEATHER_FALLBACK } from "../../../constants/weather-config";
import { isDaytimeBySchedule } from "../../../lib/weather-detection";
import type { WeatherInfo } from "./use-weather-widget";

/**
 * Không đăng ký sự kiện vì snapshot chỉ phân biệt server/client.
 *
 * @returns Hàm hủy đăng ký rỗng.
 */
const subscribeNoop = () => () => {};

/**
 * Xác nhận snapshot đang chạy ở client.
 *
 * @returns True.
 */
const getClientSnapshot = () => true;

/**
 * Giữ snapshot ổn định khi prerender server.
 *
 * @returns False.
 */
const getServerSnapshot = () => false;

/**
 * Kiểm tra chất lượng được lưu trên thiết bị.
 *
 * @param value - Giá trị storage không tin cậy.
 * @returns True khi là profile hỗ trợ.
 */
function isSceneQuality(value: unknown): value is SceneQuality {
  return value === "auto" || value === "low";
}
/**
 * Kiểm tra cờ dừng cảnh trong storage.
 *
 * @param value - Giá trị storage không tin cậy.
 * @returns True khi là boolean.
 */
function isBoolean(value: unknown): value is boolean {
  return typeof value === "boolean";
}

/**
 * Hook điều phối toàn bộ trạng thái thời tiết, sấm sét và giao diện ngày/đêm trên trang Home.
 *
 * @returns Trạng thái thời tiết, trigger tia sét, các cờ boolean isNight, isDay, isStorm, isFog và các callback xử lý.
 */
export function useHomeHero() {
  const isDesktop = useMediaQuery(SCENE_CONFIG.desktopQuery);
  const reducedMotion = useMediaQuery(SCENE_CONFIG.reducedMotionQuery);
  const [paused, setPaused] = useStoredPreference(SCENE_CONFIG.pausedKey, false, isBoolean);
  const [quality, setQuality] = useStoredPreference<SceneQuality>(
    SCENE_CONFIG.qualityKey,
    "auto",
    isSceneQuality,
  );
  const isMounted = useSyncExternalStore(subscribeNoop, getClientSnapshot, getServerSnapshot);
  const [weatherState, setWeatherState] = useState<WeatherInfo | null>(null);
  const [cardsHidden, setCardsHidden] = useState(false);

  const [thunderTrigger, setThunderTrigger] = useState(0);

  /**
   * Cập nhật thông tin thời tiết của hero; giữ tham chiếu cũ khi các trường dùng hiển thị không đổi.
   * @param info - Thông tin thời tiết mới từ widget, gồm hiệu ứng, nhiệt độ và gợi ý âm thanh.
   */
  const handleWeatherChange = useCallback((info: WeatherInfo) => {
    setWeatherState((prev) => {
      if (
        prev &&
        prev.effect === info.effect &&
        prev.temperature === info.temperature &&
        prev.isDay === info.isDay &&
        prev.windSpeed === info.windSpeed &&
        prev.rainIntensity === info.rainIntensity &&
        prev.suggestedTrack === info.suggestedTrack &&
        prev.sunrise === info.sunrise &&
        prev.sunset === info.sunset &&
        prev.moonPhase === info.moonPhase
      ) {
        return prev;
      }
      return info;
    });
  }, []);

  /**
   * Tăng bộ đếm kích hoạt hiệu ứng tia sét trên hero.
   */
  const handleThunderStrike = useCallback(() => {
    setThunderTrigger((prev) => prev + 1);
  }, []);

  const fallback = DEFAULT_WEATHER_FALLBACK.danang;
  const fallbackIsDay = isMounted ? isDaytimeBySchedule(fallback.sunrise, fallback.sunset) : false;
  const resolvedWeather: WeatherInfo = weatherState ?? {
    effect: fallbackIsDay ? "sunny" : "night",
    temperature: fallback.temperature,
    isDay: fallbackIsDay,
    windSpeed: fallback.windSpeed,
    rainIntensity: "medium",
    suggestedTrack: fallbackIsDay ? "lofi" : "ocean",
    sunrise: fallback.sunrise,
    sunset: fallback.sunset,
    moonPhase: fallback.moonPhase,
  };

  const isNight = resolvedWeather.effect === "night" || !resolvedWeather.isDay;
  const isDay = !isNight;
  const isStorm = resolvedWeather.effect === "storm";
  const isFog = resolvedWeather.effect === "fog";

  // Palette chỉ áp dụng khung public hiện tại; không ghi đè theme đã chọn của toàn app.
  useEffect(() => {
    const shell = document.querySelector<HTMLElement>("[data-public-shell]");
    if (!shell) return;
    shell.dataset.pageTheme = isDay && !isStorm ? "light" : "dark";
    return () => {
      delete shell.dataset.pageTheme;
    };
  }, [isDay, isStorm]);

  return {
    isDesktop,
    reducedMotion,
    paused,
    setPaused,
    quality,
    setQuality,
    cardsHidden,
    setCardsHidden,
    weatherState: resolvedWeather,
    hasWeatherReady: weatherState !== null && isMounted,
    thunderTrigger,
    handleWeatherChange,
    handleThunderStrike,
    isNight,
    isDay,
    isStorm,
    isFog,
  };
}
