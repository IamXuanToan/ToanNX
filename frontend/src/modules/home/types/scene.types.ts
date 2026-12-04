/** Hiệu ứng mô phỏng độc lập với dữ liệu thời tiết quan trắc. */
export type WeatherEffectType = "auto" | "rain" | "storm" | "sunny" | "fog" | "night";
/** Cường độ mưa của khung cảnh. */
export type RainIntensityType = "light" | "medium" | "heavy";
/** Cấu hình chất lượng lưu trên thiết bị; không gửi lên server. */
export type SceneQuality = "auto" | "low";
/** Đầu vào công khai của renderer Canvas trang Home. */
export interface WeatherCanvasProps {
  effect: WeatherEffectType;
  temperature?: number;
  isDay?: boolean;
  windSpeed?: number;
  rainIntensity?: RainIntensityType;
  sunrise?: string;
  sunset?: string;
  moonPhase?: number;
  onThunderStrike?: () => void;
  locale?: string;
  paused?: boolean;
  quality?: SceneQuality;
}
