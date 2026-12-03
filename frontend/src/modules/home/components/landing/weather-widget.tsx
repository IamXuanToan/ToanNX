"use client";
import { RotateCw, Wind } from "lucide-react";
import { useTranslations } from "next-intl";
import { TimestampText } from "@/shares/components/common/timestamp-text";
import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { Badge } from "@/shares/components/ui/badge";
import { Button } from "@/shares/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shares/components/ui/popover";
import { useWeatherWidget, type WeatherInfo } from "./hooks/use-weather-widget";
import { WeatherIcon } from "./weather-icon";
export type { LocationKey, WeatherData } from "../../store/weather-store";
export type { WeatherInfo } from "./hooks/use-weather-widget";
/**
 * Hợp đồng dữ liệu và callback cấu hình cho `weather-widget`.
 */
interface WeatherWidgetProps {
  onWeatherChange: (info: WeatherInfo) => void;
  isDay?: boolean;
}

/**
 * Hiển thị số đo thật và trạng thái nguồn, điều khiển mô phỏng ở vùng riêng.
 *
 * @param props - Callback cảnh và palette do Home quản lý.
 * @param props.onWeatherChange - Callback cho tương tác `onWeatherChange`, do component cha cung cấp.
 * @param props.isDay - Cờ điều kiện ban ngày của hiệu ứng thời tiết. Mặc định `true`.
 * @returns Widget thời tiết có nhãn stale/fallback và điều khiển dùng được trên mobile.
 */
export function WeatherWidget({ onWeatherChange, isDay = true }: WeatherWidgetProps) {
  const t = useTranslations("common.home");
  const state = useWeatherWidget({ onWeatherChange, isDay });
  const { weatherData, selectedEffect, sourceStatus } = state;
  return (
    <section
      aria-label={t("weather.widgetLabel")}
      className="border-border/60 bg-card/75 text-card-foreground flex min-w-0 flex-col gap-2 rounded-2xl border p-4 shadow-sm backdrop-blur-md sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="bg-muted/70 flex rounded-xl p-1">
          {(["danang", "quangtri"] as const).map((location) => (
            <Button
              key={location}
              size="sm"
              variant={state.selectedLocation === location ? "default" : "ghost"}
              className="h-10 rounded-xl px-3"
              aria-pressed={state.selectedLocation === location}
              onClick={() => state.handleLocationChange(location)}
            >
              {t(`locations.${location}`)}
            </Button>
          ))}
        </div>
        <AppTooltip
          content={t(
            state.refreshDisabled && !state.isUpdating
              ? "weather.refreshCooldown"
              : "weather.reload",
          )}
        >
          <span className="inline-flex">
            <Button
              variant="ghost"
              size="icon"
              className="size-10 rounded-xl"
              onClick={state.handleReload}
              disabled={state.refreshDisabled}
              aria-label={t("weather.reload")}
            >
              <RotateCw
                aria-hidden="true"
                className={`size-4 ${state.isUpdating ? "animate-spin motion-reduce:animate-none" : ""}`}
              />
            </Button>
          </span>
        </AppTooltip>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs" role="status">
        <Badge variant="outline">{t(`weather.sourceStatus.${sourceStatus}`)}</Badge>
        {state.isUpdating && sourceStatus !== "loading" ? (
          <span>{t("weather.updating")}</span>
        ) : null}
        {state.isStormActive ? (
          <Badge variant="outline" className="text-warning">
            {t("weather.stormObserved")}
          </Badge>
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <WeatherIcon conditionKey={weatherData.conditionKey} isDay={state.effectiveIsDay} />
          <div className="min-w-0">
            <p className="font-mono text-5xl font-bold tabular-nums">
              {sourceStatus === "loading" ? "—" : weatherData.temperature}
              <span className="text-muted-foreground text-2xl">°C</span>
            </p>
            <p className="mt-1 text-sm">
              {sourceStatus === "loading"
                ? t("weather.updating")
                : t(`weather.condition.${weatherData.conditionKey}`)}
            </p>
          </div>
        </div>
        <p className="text-muted-foreground text-right text-xs">
          {t("weather.feelsLike")}
          <strong className="text-foreground mt-1 block text-xl">
            {sourceStatus === "loading" ? "—" : weatherData.feelsLike}°C
          </strong>
        </p>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-2 border-y py-3 text-xs sm:grid-cols-3">
        <span>
          {t("weather.humidity")}: <strong>{weatherData.humidity}%</strong>
        </span>
        <span>
          {t("weather.wind")}: <strong>{weatherData.windSpeed} km/h</strong>
        </span>
        <span>
          {t("weather.pressure")}: <strong>{weatherData.surfacePressure} hPa</strong>
        </span>
        <span>
          {t("weather.sunrise")}: <strong>{weatherData.sunrise}</strong>
        </span>
        <span>
          {t("weather.sunset")}: <strong>{weatherData.sunset}</strong>
        </span>
        <span>{t(state.effectiveIsDay ? "weather.daytime" : "weather.nighttime")}</span>
      </div>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="h-10 rounded-xl">
            {t("scene.choose")}: {t(`weather.effects.${selectedEffect}`)}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          data-page-theme={isDay ? "light" : "dark"}
          className="w-80 max-w-[calc(100vw-2rem)] space-y-2"
          align="end"
        >
          <p className="text-muted-foreground text-xs">
            {t(selectedEffect === "auto" ? "weather.sceneAuto" : "weather.simulation", {
              effect: t(`weather.effects.${selectedEffect}`),
            })}
          </p>
          <div className="grid grid-cols-3 gap-1">
            {(["auto", "rain", "storm", "sunny", "fog", "night"] as const).map((effect) => (
              <Button
                key={effect}
                size="sm"
                variant={selectedEffect === effect ? "secondary" : "ghost"}
                className="h-10 min-w-0 rounded-xl px-2 text-xs"
                aria-pressed={selectedEffect === effect}
                onClick={() => state.setSelectedEffect(effect)}
              >
                {t(`weather.effects.${effect}`)}
              </Button>
            ))}
          </div>
          {state.isRainActive ? (
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-xs">{t("weather.rainLabel")}:</span>
              {(["light", "medium", "heavy"] as const).map((level) => (
                <Button
                  key={level}
                  size="sm"
                  className="h-10 rounded-xl text-xs"
                  variant={state.rainIntensity === level ? "secondary" : "ghost"}
                  aria-pressed={state.rainIntensity === level}
                  onClick={() => state.setRainIntensity(level)}
                >
                  {t(`weather.rainIntensity.${level}`)}
                </Button>
              ))}
            </div>
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            className="h-10 rounded-xl text-xs"
            onClick={state.toggleWind}
          >
            <Wind aria-hidden="true" className="size-4" />
            {t("weather.simulatedWind", { multiplier: state.windMultiplier.toFixed(1) })}
          </Button>
        </PopoverContent>
      </Popover>
      {selectedEffect !== "auto" ? (
        <p className="text-muted-foreground text-xs" role="status">
          {t("weather.simulation", { effect: t(`weather.effects.${selectedEffect}`) })}
        </p>
      ) : null}
      <div className="text-muted-foreground space-y-1 text-xs">
        {state.fetchedAt ? (
          <p>
            {t("weather.updatedAt")}: <TimestampText value={state.fetchedAt} />
          </p>
        ) : null}
        <p>{t("weather.attribution")}</p>
      </div>
    </section>
  );
}
