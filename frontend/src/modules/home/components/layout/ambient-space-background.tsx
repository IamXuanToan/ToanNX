"use client";

import type { ReactNode } from "react";
import dynamic from "next/dynamic";
import { useLocale } from "next-intl";

import { useHomeHero } from "../landing/hooks/use-home-hero";
import { SceneFloatingActions } from "./scene-floating-actions";

const WeatherCanvas = dynamic(
  () => import("../landing/weather-canvas").then((module) => module.WeatherCanvas),
  { ssr: false },
);

/**
 * Khung nền bầu trời và hoạt cảnh thiên nhiên (WeatherCanvas) dùng chung cho các trang tiện ích
 * công khai để giữ đồng bộ không gian thư giãn và giao diện kính mờ giống trang Home.
 *
 * @param props - Nội dung trang con.
 * @param props.children - Nội dung con cần đặt trong khung hiển thị.
 * @returns Khung nền thiên nhiên bọc nội dung trang con.
 */
export function AmbientSpaceBackground({ children }: { children: ReactNode }) {
  const locale = useLocale();
  const {
    weatherState,
    hasWeatherReady,
    handleThunderStrike,
    isNight,
    isDay,
    isStorm,
    isFog,
    isDesktop,
    paused,
    setPaused,
    quality,
    setQuality,
    cardsHidden,
    setCardsHidden,
  } = useHomeHero();

  return (
    <div
      className={`relative flex min-h-svh w-full flex-col overflow-x-hidden md:h-svh md:overflow-hidden ${
        hasWeatherReady ? "transition-colors duration-1000" : ""
      } ${
        isStorm
          ? "dark bg-gradient-to-b from-[#0b0e17] via-[#0f1422] to-[#090c14] text-slate-100"
          : isNight
            ? "dark bg-gradient-to-b from-[#050711] via-[#080d1e] to-[#04060d] text-slate-100"
            : isFog
              ? "bg-gradient-to-b from-[#cedee8] via-[#dae6ee] to-[#e7f0f5] text-slate-800"
              : "bg-gradient-to-b from-[#eaf4fc] via-[#f3f7fa] to-[#f9fbfb] text-slate-800"
      }`}
    >
      <div className="hidden md:block">
        {isDesktop ? (
          <WeatherCanvas
            effect={weatherState.effect}
            temperature={weatherState.temperature}
            isDay={isDay}
            windSpeed={weatherState.windSpeed}
            rainIntensity={weatherState.rainIntensity}
            sunrise={weatherState.sunrise}
            sunset={weatherState.sunset}
            moonPhase={weatherState.moonPhase}
            onThunderStrike={handleThunderStrike}
            locale={locale}
            paused={paused}
            quality={quality}
          />
        ) : null}
      </div>
      <div
        className={`relative z-10 flex min-h-0 flex-1 flex-col pt-14 pb-20 transition-all duration-300 md:pt-16 md:pb-20 ${
          cardsHidden ? "pointer-events-none scale-[0.98] opacity-0" : "opacity-100"
        }`}
      >
        {children}
      </div>

      <SceneFloatingActions
        paused={paused}
        onTogglePaused={() => setPaused(!paused)}
        quality={quality}
        onToggleQuality={() => setQuality(quality === "low" ? "auto" : "low")}
        cardsHidden={cardsHidden}
        onToggleCardsHidden={() => setCardsHidden(!cardsHidden)}
      />
    </div>
  );
}
