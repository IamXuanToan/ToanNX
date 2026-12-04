import { getSyncedNow } from "@/shares/lib/server-time";
import { DEFAULT_TIMEZONE } from "@/shares/constants/locale";
import { safeFetch } from "@/shares/lib/api/safe-fetch";

import { HOME_EXTERNAL_APIS } from "../constants/api-endpoints";
import {
  buildWeatherQuerySignature,
  DEFAULT_WEATHER_FALLBACK,
  WEATHER_DETAIL_LOCATIONS,
  WEATHER_QUERY_CURRENT_FIELDS,
  type WeatherDetailLocationKey,
} from "../constants/weather-config";
import { detectWeatherCondition, isDaytimeBySchedule } from "../lib/weather-detection";
import {
  calculateAstronomicalMoonPhase,
  type LocationKey,
  useWeatherStore,
} from "../store/weather-store";

/** Dữ liệu dự báo thời tiết cho một ngày trong chuỗi 7 ngày. */
export interface DailyForecastItem {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  rainProbability: number;
  precipitationSum: number;
  sunrise: string;
  sunset: string;
}

/** Chỉ số chất lượng không khí (EAQI, US AQI, bụi mịn PM2.5/PM10) và tia UV. */
export interface AirQualitySnapshot {
  europeanAqi: number;
  usAqi: number;
  pm25: number;
  pm10: number;
  uvIndex: number;
}

/** Ảnh chụp dữ liệu thời tiết hiện tại, dự báo 7 ngày và AQI cho một địa điểm. */
export interface WeatherDetailSnapshot {
  location: WeatherDetailLocationKey;
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  pressure: number;
  weatherCode: number;
  daily: DailyForecastItem[];
  airQuality: AirQualitySnapshot | null;
}

/**
 * Service lấy dự báo thời tiết 7 ngày (Open-Meteo Forecast) và chất lượng không khí/UV
 * (Open-Meteo Air Quality - CAMS Châu Âu) cho 4 địa điểm: Đà Nẵng, Ninh Châu (Quảng Trị), Hà Nội, TP.HCM.
 */
export const weatherDetailService = {
  /**
   * Tải dữ liệu chi tiết thời tiết 7 ngày (kèm tỷ lệ mưa) và chỉ số AQI/UV cho một địa điểm.
   *
   * @param locationKey - Mã địa điểm (`danang` | `quangtri` | `hanoi` | `hochiminh`).
   * @param signal - Tín hiệu hủy request từ React Query.
   * @returns Dữ liệu thời tiết 7 ngày kèm AQI.
   * @throws Error Khi gọi API Open-Meteo Forecast thất bại hoặc trả về mã lỗi HTTP.
   */
  async fetchDetail(
    locationKey: WeatherDetailLocationKey,
    signal?: AbortSignal,
  ): Promise<WeatherDetailSnapshot> {
    const loc = WEATHER_DETAIL_LOCATIONS[locationKey];

    const forecastUrl =
      `${HOME_EXTERNAL_APIS.openMeteoForecast}?latitude=${loc.lat}&longitude=${loc.lon}` +
      `&current=${WEATHER_QUERY_CURRENT_FIELDS}` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,sunrise,sunset` +
      `&forecast_days=7&timezone=${encodeURIComponent(DEFAULT_TIMEZONE)}`;

    const aqiUrl =
      `${HOME_EXTERNAL_APIS.openMeteoAirQuality}?latitude=${loc.lat}&longitude=${loc.lon}` +
      `&current=european_aqi,us_aqi,pm2_5,pm10,uv_index&timezone=${encodeURIComponent(DEFAULT_TIMEZONE)}`;

    const [forecastRes, aqiRes] = await Promise.allSettled([
      safeFetch(forecastUrl, { signal }),
      safeFetch(aqiUrl, { signal }),
    ]);

    if (forecastRes.status !== "fulfilled" || !forecastRes.value.ok) {
      throw new Error("Không tải được dữ liệu thời tiết Open-Meteo");
    }

    const fJson = (await forecastRes.value.json()) as {
      current?: {
        temperature_2m?: number;
        apparent_temperature?: number;
        relative_humidity_2m?: number;
        is_day?: number;
        precipitation?: number;
        cloud_cover?: number;
        wind_speed_10m?: number;
        wind_gusts_10m?: number;
        surface_pressure?: number;
        weather_code?: number;
      };
      daily?: {
        time?: string[];
        weather_code?: number[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        precipitation_probability_max?: number[];
        precipitation_sum?: number[];
        sunrise?: string[];
        sunset?: string[];
      };
    };

    const dailyTimes = fJson.daily?.time ?? [];
    const daily: DailyForecastItem[] = dailyTimes.map((date, idx) => ({
      date,
      weatherCode: fJson.daily?.weather_code?.[idx] ?? 0,
      tempMax: Math.round(fJson.daily?.temperature_2m_max?.[idx] ?? 0),
      tempMin: Math.round(fJson.daily?.temperature_2m_min?.[idx] ?? 0),
      rainProbability: Math.round(fJson.daily?.precipitation_probability_max?.[idx] ?? 0),
      precipitationSum: Number((fJson.daily?.precipitation_sum?.[idx] ?? 0).toFixed(1)),
      sunrise: fJson.daily?.sunrise?.[idx]?.split("T")[1] ?? "--:--",
      sunset: fJson.daily?.sunset?.[idx]?.split("T")[1] ?? "--:--",
    }));

    let airQuality: AirQualitySnapshot | null = null;
    if (aqiRes.status === "fulfilled" && aqiRes.value.ok) {
      const aJson = (await aqiRes.value.json()) as {
        current?: {
          european_aqi?: number;
          us_aqi?: number;
          pm2_5?: number;
          pm10?: number;
          uv_index?: number;
        };
      };
      if (aJson.current) {
        airQuality = {
          europeanAqi: Math.round(aJson.current.european_aqi ?? 0),
          usAqi: Math.round(aJson.current.us_aqi ?? 0),
          pm25: Number((aJson.current.pm2_5 ?? 0).toFixed(1)),
          pm10: Number((aJson.current.pm10 ?? 0).toFixed(1)),
          uvIndex: Number((aJson.current.uv_index ?? 0).toFixed(1)),
        };
      }
    }

    const snapshot: WeatherDetailSnapshot = {
      location: locationKey,
      temperature: Math.round(fJson.current?.temperature_2m ?? 0),
      feelsLike: Math.round(fJson.current?.apparent_temperature ?? 0),
      humidity: Math.round(fJson.current?.relative_humidity_2m ?? 0),
      windSpeed: Math.round(fJson.current?.wind_speed_10m ?? 0),
      pressure: Math.round(fJson.current?.surface_pressure ?? 1013),
      weatherCode: fJson.current?.weather_code ?? 0,
      daily,
      airQuality,
    };

    // Đồng bộ cache ngược về store trang Home cho Đà Nẵng / Quảng Trị để 2 trang luôn khớp số liệu
    if (locationKey === "danang" || locationKey === "quangtri") {
      const homeKey: LocationKey = locationKey;
      const cur = fJson.current;
      const wCode = snapshot.weatherCode;
      const wGusts = Math.round(cur?.wind_gusts_10m ?? 15);
      const prec = cur?.precipitation ?? 0;
      const fallbackLoc = DEFAULT_WEATHER_FALLBACK[homeKey];
      const sunriseStr = daily[0]?.sunrise !== "--:--" ? daily[0]?.sunrise : fallbackLoc.sunrise;
      const sunsetStr = daily[0]?.sunset !== "--:--" ? daily[0]?.sunset : fallbackLoc.sunset;
      const resolvedIsDay =
        typeof cur?.is_day === "number"
          ? cur.is_day === 1
          : isDaytimeBySchedule(sunriseStr, sunsetStr);

      useWeatherStore.getState().setCachedWeather(
        homeKey,
        {
          temperature: snapshot.temperature,
          feelsLike: snapshot.feelsLike,
          humidity: snapshot.humidity,
          windSpeed: snapshot.windSpeed,
          windGusts: wGusts,
          surfacePressure: snapshot.pressure,
          cloudCover: Math.round(cur?.cloud_cover ?? 30),
          visibility: 10000,
          precipitation: prec,
          isDay: resolvedIsDay,
          weatherCode: wCode,
          conditionKey: detectWeatherCondition(
            wCode,
            wGusts,
            snapshot.windSpeed,
            snapshot.pressure,
            prec,
          ),
          sunrise: sunriseStr,
          sunset: sunsetStr,
          moonPhase: calculateAstronomicalMoonPhase(getSyncedNow()),
        },
        buildWeatherQuerySignature(homeKey),
      );
    }

    return snapshot;
  },
};
