"use client";
import { useEffect, useRef } from "react";
import { startWeatherScene } from "../../../lib/canvas/weather-scene";
import type { WeatherCanvasProps } from "../../../types/scene.types";
export type {
  WeatherCanvasProps,
  WeatherEffectType,
  RainIntensityType,
} from "../../../types/scene.types";

/**
 * Gắn renderer vào canvas và cập nhật snapshot mà không mất pose khi dữ liệu mới về.
 *
 * @param props - Hiệu ứng, chất lượng, tạm dừng và dữ liệu thời tiết.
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
 * @returns Ref gắn vào canvas trang trí.
 */
export function useWeatherCanvas(props: WeatherCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef(props);
  const rendererRef = useRef<ReturnType<typeof startWeatherScene> | null>(null);
  useEffect(() => {
    propsRef.current = props;
  });
  useEffect(() => {
    if (!canvasRef.current) return;
    const renderer = startWeatherScene(canvasRef.current, () => propsRef.current);
    rendererRef.current = renderer;
    return () => {
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [props.effect, props.isDay, props.rainIntensity, props.quality]);
  useEffect(() => {
    rendererRef.current?.invalidate();
  }, [props.paused]);
  return { canvasRef };
}
