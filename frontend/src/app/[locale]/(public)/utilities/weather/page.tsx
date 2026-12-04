import { WeatherDetailView } from "@/modules/home/views/utilities/weather-detail-view";
import { createPageMetadata } from "@/shares/lib/seo";

/**
 * Hàm tạo metadata của trang, dùng khóa tiêu đề i18n `common.nav.weather`.
 */
export const generateMetadata = createPageMetadata({
  title: "common.nav.weather",
  index: false,
});

/**
 * Trang tiện ích Thời tiết & Chất lượng không khí (noindex).
 *
 * @returns WeatherDetailView.
 */
export default function PublicWeatherPage() {
  return <WeatherDetailView />;
}
