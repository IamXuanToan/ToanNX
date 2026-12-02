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
 * @param props - Hiệu ứng, chất lượng, tạm dừng và dữ liệu thời tiết.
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
