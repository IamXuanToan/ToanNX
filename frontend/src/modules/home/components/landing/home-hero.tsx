"use client";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { SceneFloatingActions } from "../layout/scene-floating-actions";
import { ChillAudio } from "./chill-audio";
import { ClockWidget } from "./clock-widget";
import { WeatherWidget } from "./weather-widget";
import { useHomeHero } from "./hooks/use-home-hero";

const WeatherCanvas = dynamic(
  () => import("./weather-canvas").then((module) => module.WeatherCanvas),
  { ssr: false },
);

/**
 * Ghép nội dung phía trên background phủ toàn viewport, cảnh sân vườn neo ở đáy.
 *
 * @returns Trang Home responsive với điều khiển cảnh và âm thanh độc lập.
 */
export function HomeHero() {
  const t = useTranslations("common.home");
  const locale = useLocale();
  const state = useHomeHero();
  const { weatherState, isDay, isStorm, isFog } = state;
  return (
    <div
      data-page-theme={isDay && !isStorm ? "light" : "dark"}
      className={`text-foreground relative flex min-h-svh flex-col overflow-x-clip ${!isDay || isStorm ? "bg-background" : isFog ? "bg-muted" : "from-info-bg via-background to-background bg-linear-to-b"}`}
    >
      <div
        className="pointer-events-none fixed inset-0 z-0 hidden md:block"
        data-home-scene=""
        aria-hidden="true"
      >
        {state.isDesktop ? (
          <WeatherCanvas
            {...weatherState}
            locale={locale}
            paused={state.paused}
            quality={state.quality}
            onThunderStrike={state.handleThunderStrike}
          />
        ) : null}
      </div>
      <div
        className={`relative z-10 mx-auto my-auto flex w-full max-w-5xl flex-col items-center px-4 pt-20 pb-24 transition-all duration-300 sm:px-6 md:pb-44 ${
          state.cardsHidden ? "pointer-events-none scale-[0.98] opacity-0" : "opacity-100"
        }`}
      >
        <div className="text-center">
          <p className="text-muted-foreground border-border/50 bg-card/55 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold tracking-widest uppercase backdrop-blur-xs">
            <span className="bg-primary inline-block size-1.5 animate-pulse rounded-full" />
            {t("greeting")}
          </p>
          <div className="mt-2 flex justify-center">
            <h1 className="hero-name-wrap text-4xl font-extrabold tracking-tight select-none sm:text-5xl">
              <span className="hero-name-aura" aria-hidden="true" />
              <span className="hero-name-gradient relative inline-block px-1">
                {t("name")}
                <span className="hero-name-shine" aria-hidden="true">
                  {t("name")}
                </span>
              </span>
              <span className="hero-name-underline" aria-hidden="true" />
            </h1>
          </div>
        </div>
        <div className="mt-6 grid w-full grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
          <ClockWidget isDay={isDay && !isStorm} />
          <WeatherWidget onWeatherChange={state.handleWeatherChange} isDay={isDay && !isStorm} />
        </div>
        <div className="mt-4 w-full max-w-3xl">
          <ChillAudio
            isDay={isDay && !isStorm}
            suggestedTrack={weatherState.suggestedTrack}
            thunderTrigger={state.thunderTrigger}
          />
        </div>
      </div>

      <SceneFloatingActions
        paused={state.paused}
        onTogglePaused={() => state.setPaused(!state.paused)}
        quality={state.quality}
        onToggleQuality={() => state.setQuality(state.quality === "low" ? "auto" : "low")}
        cardsHidden={state.cardsHidden}
        onToggleCardsHidden={() => state.setCardsHidden(!state.cardsHidden)}
      />
    </div>
  );
}
