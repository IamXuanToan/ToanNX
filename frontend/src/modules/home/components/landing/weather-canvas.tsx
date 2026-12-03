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
 * @param props.effect - Hiệu ứng hiển thị được chọn cho nhãn hoặc nội dung.
 * @param props.isDay - Cờ điều kiện ban ngày của hiệu ứng thời tiết.
 * @param props.windSpeed - Tốc độ gió hiện tại dùng khi phân loại điều kiện thời tiết.
 * @param props.onThunderStrike - Callback cho tương tác `onThunderStrike`, do component cha cung cấp.
 * @param props.locale - Mã ngôn ngữ dùng để dịch nội dung và dựng URL.
 * @param props.paused - Cờ tạm dừng hoạt ảnh hoặc bộ đếm của phần hiển thị.
 * @param props.quality - Mức chất lượng hiệu ứng được chọn để điều chỉnh chi phí kết xuất.
 * @param props.temperature - Nhiệt độ tại vị trí dùng để dựng cảnh hoặc thông tin thời tiết.
 * @param props.rainIntensity - Mức cường độ mưa dùng để chọn mật độ và hiệu ứng mưa.
 * @param props.sunrise - Mốc bình minh tại vị trí và ngày đang hiển thị.
 * @param props.sunset - Mốc hoàng hôn tại vị trí và ngày đang hiển thị.
 * @param props.moonPhase - Pha Mặt Trăng dùng để chọn thông tin và hình ảnh hiển thị.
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
