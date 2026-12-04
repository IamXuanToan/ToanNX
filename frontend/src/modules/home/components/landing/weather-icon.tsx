"use client";

import { CloudFog, CloudLightning, CloudRain, CloudSun, Moon, Sun } from "lucide-react";

import { type WeatherData } from "../../store/weather-store";

/**
 * Hiển thị icon thời tiết tương ứng trạng thái khí tượng và ngày/đêm.
 *
 * @param props - `conditionKey`, `isDay` và `className` tùy chọn.
 * @param props.conditionKey - Mã điều kiện thời tiết dùng chọn cảnh và hiệu ứng.
 * @param props.isDay - Cờ điều kiện ban ngày của hiệu ứng thời tiết.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng. Mặc định `"size-10 sm:size-12"`.
 * @returns Icon thời tiết từ `lucide-react`.
 */
export function WeatherIcon({
  conditionKey,
  isDay,
  className = "size-10 sm:size-12",
}: {
  conditionKey: WeatherData["conditionKey"];
  isDay: boolean;
  className?: string;
}) {
  if (!isDay) {
    return <Moon className={`${className} text-indigo-400 drop-shadow-md`} />;
  }
  if (conditionKey === "storm") {
    return (
      <CloudLightning className={`${className} animate-pulse text-amber-500 drop-shadow-md`} />
    );
  }
  if (conditionKey === "rain") {
    return <CloudRain className={`${className} text-sky-500 drop-shadow-md`} />;
  }
  if (conditionKey === "fog") {
    return <CloudFog className={`${className} text-slate-400 drop-shadow-md`} />;
  }
  if (conditionKey === "cloudy") {
    return <CloudSun className={`${className} text-amber-500 drop-shadow-md`} />;
  }
  return <Sun className={`${className} text-amber-500 drop-shadow-md`} />;
}
