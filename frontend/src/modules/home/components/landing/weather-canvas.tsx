"use client";

import {
  type RainIntensityType,
  useWeatherCanvas,
  type WeatherCanvasProps,
  type WeatherEffectType,
} from "./hooks/use-weather-canvas";

export type { RainIntensityType, WeatherCanvasProps, WeatherEffectType };

/**
 * Khung vẽ canvas diễn hoạt thời tiết và phong cảnh trang chủ (Peaceful Diorama):
 * - Tự động đồng bộ bầu trời: Nắng ấm, Đêm sao, Mưa rơi, Dông bão & Sấm sét, Sương mù.
 * - Khung cảnh thiên nhiên chân trang: Hồ cá Koi bơi lội, chàng trai buông cần câu, chú chó Shiba, mèo mướp và nhà nhỏ phong cách Studio Ghibli.
 * - Renderer thuần được useWeatherCanvas quản lý vòng đời, chạy theo timestamp requestAnimationFrame.
 *
 * @param props - Thuộc tính `WeatherCanvasProps`.
 * @returns Thẻ canvas trang trí phủ toàn viewport phía sau nội dung.
 */
export function WeatherCanvas(props: WeatherCanvasProps) {
  const { canvasRef } = useWeatherCanvas(props);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 size-full"
    />
  );
}
