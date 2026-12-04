"use client";

import { Droplets, Gauge, MapPin, RotateCw, Sunrise, Sunset, Wind } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Badge } from "@/shares/components/ui/badge";
import { Button } from "@/shares/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shares/components/ui/card";
import { Skeleton } from "@/shares/components/ui/skeleton";
import { DEFAULT_TIMEZONE } from "@/shares/constants/locale";
import { formatExplicitDate, parseDateValue } from "@/shares/lib/date-time-format";

import type { WeatherDetailLocationKey } from "../../constants/weather-config";
import { detectWeatherCondition } from "../../lib/weather-detection";
import { WeatherIcon } from "../landing/weather-icon";
import { useWeatherDetail } from "./hooks/use-weather-detail";

const GLASS_CARD_CLASS =
  "rounded-2xl border-white/50 bg-white/45 shadow-lg shadow-black/5 backdrop-blur-xl dark:border-white/10 dark:bg-black/40 dark:shadow-black/20";

const GLASS_SUB_CLASS =
  "rounded-xl border border-white/50 bg-white/45 dark:border-white/10 dark:bg-white/[0.08]";

const LOCATION_OPTIONS: ReadonlyArray<{
  key: WeatherDetailLocationKey;
  labelKey: "danang" | "quangtri" | "hanoi" | "hochiminh";
  noteKey:
    "weatherDanangNote" | "weatherQuangtriNote" | "weatherHanoiNote" | "weatherHochiminhNote";
}> = [
  { key: "danang", labelKey: "danang", noteKey: "weatherDanangNote" },
  { key: "quangtri", labelKey: "quangtri", noteKey: "weatherQuangtriNote" },
  { key: "hanoi", labelKey: "hanoi", noteKey: "weatherHanoiNote" },
  { key: "hochiminh", labelKey: "hochiminh", noteKey: "weatherHochiminhNote" },
];

/**
 * Mức sắc thái hiển thị badge đánh giá chất lượng không khí và UV.
 */
type LevelTone = "good" | "moderate" | "poor";

const TONE_BADGE_CLASS: Record<LevelTone, string> = {
  good: "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  moderate: "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300",
  poor: "border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300",
};

/**
 * Đánh giá chỉ số chất lượng không khí Châu Âu (EAQI).
 *
 * @param value - Chỉ số EAQI.
 * @returns Cặp khóa nhãn dịch và mức màu ngữ nghĩa.
 */
function evaluateEuAqi(value: number) {
  if (value <= 20) return { labelKey: "aqiVeryGood" as const, tone: "good" as const };
  if (value <= 40) return { labelKey: "aqiGood" as const, tone: "good" as const };
  if (value <= 60) return { labelKey: "aqiModerate" as const, tone: "moderate" as const };
  if (value <= 80) return { labelKey: "aqiPoor" as const, tone: "poor" as const };
  return { labelKey: "aqiUnhealthy" as const, tone: "poor" as const };
}

/**
 * Đánh giá chỉ số chất lượng không khí Mỹ (US AQI).
 *
 * @param value - Chỉ số US AQI.
 * @returns Cặp khóa nhãn dịch và mức màu ngữ nghĩa.
 */
function evaluateUsAqi(value: number) {
  if (value <= 50) return { labelKey: "aqiGood" as const, tone: "good" as const };
  if (value <= 100) return { labelKey: "aqiModerate" as const, tone: "moderate" as const };
  return { labelKey: "aqiPoor" as const, tone: "poor" as const };
}

/**
 * Đánh giá chỉ số tia cực tím (UV).
 *
 * @param value - Chỉ số UV.
 * @returns Cặp khóa nhãn dịch và mức màu ngữ nghĩa.
 */
function evaluateUv(value: number) {
  if (value < 3) return { labelKey: "uvLow" as const, tone: "good" as const };
  if (value < 6) return { labelKey: "uvModerate" as const, tone: "moderate" as const };
  if (value < 8) return { labelKey: "uvHigh" as const, tone: "poor" as const };
  return { labelKey: "uvVeryHigh" as const, tone: "poor" as const };
}

/**
 * Đánh giá nồng độ bụi mịn PM2.5 theo ngưỡng tham khảo WHO.
 *
 * @param value - Nồng độ PM2.5 (μg/m³).
 * @returns Cặp khóa nhãn dịch và mức màu ngữ nghĩa.
 */
function evaluatePm25(value: number) {
  if (value <= 15) return { labelKey: "pmSafe" as const, tone: "good" as const };
  if (value <= 35) return { labelKey: "pmModerate" as const, tone: "moderate" as const };
  return { labelKey: "pmHigh" as const, tone: "poor" as const };
}

/**
 * Định dạng tên thứ theo locale cho từng ngày dự báo.
 *
 * @param isoDate - Chuỗi ngày `YYYY-MM-DD`.
 * @param index - Vị trí ngày (`0` = hôm nay, `1` = ngày mai).
 * @param locale - Mã ngôn ngữ (`vi` | `en`).
 * @param todayLabel - Nhãn Hôm nay.
 * @param tomorrowLabel - Nhãn Ngày mai.
 * @returns Nhãn thứ dễ đọc.
 */
function formatDayHeading(
  isoDate: string,
  index: number,
  locale: string,
  todayLabel: string,
  tomorrowLabel: string,
): string {
  if (index === 0) return todayLabel;
  if (index === 1) return tomorrowLabel;
  const parsed = parseDateValue(`${isoDate}T12:00:00+07:00`);
  const weekday = parsed
    ? new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: DEFAULT_TIMEZONE }).format(
        parsed,
      )
    : "";
  return weekday.charAt(0).toUpperCase() + weekday.slice(1);
}

/**
 * Giao diện chi tiết Thời tiết 7 ngày & Chất lượng không khí (AQI/UV) cho 4 địa điểm:
 * Đà Nẵng, Ninh Châu (Quảng Trị), Hà Nội và TP. Hồ Chí Minh.
 *
 * @returns Panel thời tiết & AQI.
 */
export function WeatherDetailPanel() {
  const locale = useLocale();
  const t = useTranslations("common.home");
  const tUtil = useTranslations("common.home.utilities");
  const { location, setLocation, data, isLoading, isFetching, isError, refetch } =
    useWeatherDetail();

  const activeLocationMeta =
    LOCATION_OPTIONS.find((item) => item.key === location) ?? LOCATION_OPTIONS[0];

  const currentConditionKey = data
    ? detectWeatherCondition(data.weatherCode, data.windSpeed, data.windSpeed, data.pressure, 0)
    : "clear";

  const todayForecast = data?.daily[0];
  const weekMinTemp = data ? Math.min(...data.daily.map((d) => d.tempMin)) : 20;
  const weekMaxTemp = data ? Math.max(...data.daily.map((d) => d.tempMax)) : 35;
  const weekSpan = Math.max(1, weekMaxTemp - weekMinTemp);

  const euAqiEval = data?.airQuality ? evaluateEuAqi(data.airQuality.europeanAqi) : null;
  const usAqiEval = data?.airQuality ? evaluateUsAqi(data.airQuality.usAqi) : null;
  const uvEval = data?.airQuality ? evaluateUv(data.airQuality.uvIndex) : null;
  const pmEval = data?.airQuality ? evaluatePm25(data.airQuality.pm25) : null;

  const summaryKey =
    euAqiEval?.tone === "good"
      ? "aqiSummaryGood"
      : euAqiEval?.tone === "moderate"
        ? "aqiSummaryModerate"
        : "aqiSummaryPoor";

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col justify-center gap-3 px-4 py-3 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{tUtil("weatherTitle")}</h1>
          <p className="text-foreground/75 flex items-center gap-1.5 text-xs font-medium">
            <MapPin className="text-primary size-3.5 shrink-0" />
            <span>{tUtil(activeLocationMeta.noteKey)}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-full border border-white/50 bg-white/45 p-1 backdrop-blur-md dark:border-white/10 dark:bg-black/30">
            {LOCATION_OPTIONS.map((opt) => (
              <Button
                key={opt.key}
                type="button"
                size="sm"
                variant={location === opt.key ? "default" : "ghost"}
                onClick={() => setLocation(opt.key)}
                className="h-8 rounded-full px-3 text-xs"
              >
                {t(`locations.${opt.labelKey}`)}
              </Button>
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="h-9 rounded-full border-white/50 bg-white/45 backdrop-blur-md dark:border-white/10 dark:bg-black/30"
          >
            <RotateCw className={`mr-1.5 size-3.5 ${isFetching ? "animate-spin" : ""}`} />
            {tUtil("refresh")}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
      ) : isError || !data ? (
        <Card className={GLASS_CARD_CLASS}>
          <CardContent className="text-foreground/75 py-8 text-center text-sm">
            {tUtil("loadError")}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Card className={GLASS_CARD_CLASS}>
              <CardHeader className="px-4 pt-3.5 pb-1">
                <CardTitle className="text-sm font-semibold">{tUtil("weatherCurrent")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 px-4 pb-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <WeatherIcon conditionKey={currentConditionKey} isDay={true} />
                    <div>
                      <div className="font-mono text-4xl font-bold sm:text-5xl">
                        {data.temperature}°C
                      </div>
                      <div className="text-foreground/85 text-xs font-semibold sm:text-sm">
                        {t(`weather.condition.${currentConditionKey}` as Parameters<typeof t>[0])}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1 text-right text-xs">
                    <div>
                      <span className="text-foreground/70">{tUtil("weatherFeelsLike")}: </span>
                      <strong className="font-mono text-base">{data.feelsLike}°C</strong>
                    </div>
                    {todayForecast ? (
                      <div className="text-foreground/75 flex items-center justify-end gap-3 font-mono text-[11px]">
                        <span className="flex items-center gap-1">
                          <Sunrise className="size-3.5 text-amber-500" />
                          {todayForecast.sunrise}
                        </span>
                        <span className="flex items-center gap-1">
                          <Sunset className="size-3.5 text-orange-500" />
                          {todayForecast.sunset}
                        </span>
                      </div>
                    ) : null}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 border-t border-black/10 pt-2.5 text-xs dark:border-white/10">
                  <div className="flex items-center gap-1.5">
                    <Droplets className="size-3.5 text-sky-600 dark:text-sky-400" />
                    <span>
                      {tUtil("weatherHumidity")}: <strong>{data.humidity}%</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Wind className="size-3.5 text-teal-600 dark:text-teal-400" />
                    <span>
                      {tUtil("weatherWind")}: <strong>{data.windSpeed} km/h</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Gauge className="size-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>
                      {tUtil("weatherPressure")}: <strong>{data.pressure} hPa</strong>
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className={GLASS_CARD_CLASS}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 px-4 pt-3.5 pb-1">
                <CardTitle className="text-sm font-semibold">{tUtil("weatherAqiTitle")}</CardTitle>
                {euAqiEval ? (
                  <Badge variant="outline" className={TONE_BADGE_CLASS[euAqiEval.tone]}>
                    {tUtil(euAqiEval.labelKey)}
                  </Badge>
                ) : null}
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between space-y-3 px-4 pb-3.5">
                {data.airQuality && euAqiEval && usAqiEval && uvEval && pmEval ? (
                  <>
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-4xl font-bold sm:text-5xl">
                            {data.airQuality.europeanAqi}
                          </span>
                          <span className="text-foreground/70 text-xs font-medium">
                            {tUtil("weatherEuAqi")}
                          </span>
                        </div>
                        <div className="text-foreground/85 text-xs font-semibold sm:text-sm">
                          {tUtil(summaryKey)}
                        </div>
                      </div>

                      <div className="w-28 shrink-0 space-y-1.5 sm:w-36">
                        <div className="text-foreground/65 flex justify-between font-mono text-[10px]">
                          <span>0</span>
                          <span>50</span>
                          <span>100+</span>
                        </div>
                        <div className="relative h-2 w-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500">
                          <div
                            className="border-background bg-foreground absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 shadow-sm"
                            style={{
                              left: `${Math.min(96, Math.max(4, data.airQuality.europeanAqi))}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 border-t border-black/10 pt-2.5 text-xs sm:grid-cols-3 sm:gap-2 dark:border-white/10">
                      <div className="flex items-center justify-between gap-1.5 sm:justify-start">
                        <span className="text-foreground/70">
                          {tUtil("weatherUsAqi")}:{" "}
                          <strong className="text-foreground font-mono">
                            {data.airQuality.usAqi}
                          </strong>
                        </span>
                        <Badge
                          variant="outline"
                          className={`px-1.5 py-0 text-[10px] ${TONE_BADGE_CLASS[usAqiEval.tone]}`}
                        >
                          {tUtil(usAqiEval.labelKey)}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between gap-1.5 sm:justify-center">
                        <span className="text-foreground/70">
                          PM2.5:{" "}
                          <strong className="text-foreground font-mono">
                            {data.airQuality.pm25}
                          </strong>
                        </span>
                        <Badge
                          variant="outline"
                          className={`px-1.5 py-0 text-[10px] ${TONE_BADGE_CLASS[pmEval.tone]}`}
                        >
                          {tUtil(pmEval.labelKey)}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between gap-1.5 sm:justify-end">
                        <span className="text-foreground/70">
                          {tUtil("weatherUv")}:{" "}
                          <strong className="text-foreground font-mono">
                            {data.airQuality.uvIndex}
                          </strong>
                        </span>
                        <Badge
                          variant="outline"
                          className={`px-1.5 py-0 text-[10px] ${TONE_BADGE_CLASS[uvEval.tone]}`}
                        >
                          {tUtil(uvEval.labelKey)}
                        </Badge>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-foreground/75 py-4 text-sm">{tUtil("loadError")}</div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className={GLASS_CARD_CLASS}>
            <CardHeader className="px-4 pt-3.5 pb-2">
              <CardTitle className="text-sm font-semibold">{tUtil("weatherForecast7d")}</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2.5 px-4 pb-4 sm:grid-cols-4 lg:grid-cols-7">
              {data.daily.map((day, idx) => {
                const condKey = detectWeatherCondition(
                  day.weatherCode,
                  0,
                  0,
                  1013,
                  day.precipitationSum,
                );
                const dayName = formatDayHeading(
                  day.date,
                  idx,
                  locale,
                  tUtil("todayLabel"),
                  tUtil("tomorrowLabel"),
                );
                const leftPct = ((day.tempMin - weekMinTemp) / weekSpan) * 100;
                const widthPct = Math.max(12, ((day.tempMax - day.tempMin) / weekSpan) * 100);
                const highRainChance = day.rainProbability >= 30;

                return (
                  <div
                    key={day.date}
                    className={`${GLASS_SUB_CLASS} flex flex-col items-center justify-between gap-2 p-3 text-center transition-all ${
                      idx === 0
                        ? "border-primary/40 bg-white/65 shadow-sm dark:bg-white/[0.14]"
                        : ""
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">{dayName}</div>
                      <div className="text-foreground/65 font-mono text-[10px]">
                        {formatExplicitDate(day.date)}
                      </div>
                    </div>

                    <div className="flex flex-col items-center gap-1">
                      <WeatherIcon conditionKey={condKey} isDay={true} className="size-8" />
                      <span className="text-foreground/85 text-[11px] leading-tight font-medium">
                        {t(`weather.condition.${condKey}` as Parameters<typeof t>[0])}
                      </span>
                    </div>

                    <div
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        highRainChance
                          ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                          : "text-foreground/60 bg-black/5 dark:bg-white/10"
                      }`}
                    >
                      <Droplets className="size-2.5" />
                      <span>{day.rainProbability}%</span>
                      {day.precipitationSum > 0 ? <span>· {day.precipitationSum}mm</span> : null}
                    </div>

                    <div className="w-full space-y-1">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="text-foreground/70">{day.tempMin}°</span>
                        <span className="font-bold">{day.tempMax}°</span>
                      </div>
                      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/15">
                        <div
                          className="absolute top-0 h-full rounded-full bg-gradient-to-r from-sky-400 via-amber-400 to-orange-500"
                          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </>
      )}

      <p className="text-foreground/65 text-right text-[11px] font-medium">
        {tUtil("weatherSource")}
      </p>
    </div>
  );
}
