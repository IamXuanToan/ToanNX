"use client";

import { Banknote, CalendarDays, CloudSun, Coins, Home } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";
import { SYSTEM_ROUTES } from "@/modules/system/constants/routes";
import { LanguageSwitcher } from "@/shares/components/layout/language-switcher";
import { Logo } from "@/shares/components/layout/logo";
import { ThemeSwitcher } from "@/shares/components/layout/theme-switcher";
import { Button } from "@/shares/components/ui/button";

import { HOME_NAV_ITEMS, HOME_ROUTES } from "../../constants/routes";

const NAV_ICONS = {
  home: Home,
  weather: CloudSun,
  goldPrice: Coins,
  exchangeRates: Banknote,
  lunarCalendar: CalendarDays,
} as const;

/**
 * Header và thanh điều hướng khu vực công khai:
 * - Desktop (`lg+`): thanh điều hướng trên cùng gồm Logo, menu ngang và nút đổi ngôn ngữ.
 * - Mobile/tablet (`< lg`): top bar gọn kết hợp thanh điều hướng cố định phía dưới.
 *
 * @returns Header và thanh điều hướng mobile của khu vực công khai.
 */
export function PublicHeader() {
  const t = useTranslations("common.nav");
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isAmbientSpace = isHome || pathname.startsWith("/utilities");

  return (
    <>
      <header
        className={
          isAmbientSpace
            ? "text-foreground fixed inset-x-0 top-0 z-30 border-none bg-transparent"
            : "text-foreground bg-background/85 sticky top-0 z-30 border-b backdrop-blur"
        }
      >
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 md:h-16">
          <Link
            prefetch={false}
            href={HOME_ROUTES.home}
            aria-label="ToanNX"
            className={
              isAmbientSpace
                ? "border-border/40 bg-background/60 hover:bg-background/80 flex items-center rounded-full border px-3 py-1 shadow-xs backdrop-blur-md transition-all md:px-3.5 md:py-1.5"
                : "flex items-center"
            }
          >
            <Logo />
          </Link>

          <nav
            aria-label={t("menu")}
            className={
              isAmbientSpace
                ? "border-border/40 bg-background/85 hidden items-center gap-1 rounded-full border p-1 shadow-xs backdrop-blur-md lg:flex"
                : "hidden items-center gap-1 lg:flex"
            }
          >
            {HOME_NAV_ITEMS.map((item) => {
              const Icon = NAV_ICONS[item.key];
              const active = pathname === item.href;
              return (
                <Link
                  prefetch={false}
                  key={item.key}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-foreground/80 hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="size-3.5" />
                  <span>{t(item.key)}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher
              className={
                isAmbientSpace
                  ? "border-border/40 bg-background/60 hover:bg-background/80 rounded-full border shadow-xs backdrop-blur-md"
                  : undefined
              }
            />
            {!isAmbientSpace ? <ThemeSwitcher /> : null}
            {!isAmbientSpace ? (
              <Button asChild variant="outline" className="ml-1 hidden sm:inline-flex">
                <Link prefetch={false} href={SYSTEM_ROUTES.login}>
                  {t("login")}
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      {/* Thanh điều hướng dưới cùng trên mobile (kiểu Facebook) */}
      <nav
        aria-label={t("menu")}
        className="border-border bg-background/95 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        <div className="grid h-14 grid-cols-5">
          {HOME_NAV_ITEMS.map((item) => {
            const Icon = NAV_ICONS[item.key];
            const active = pathname === item.href;
            return (
              <Link
                prefetch={false}
                key={item.key}
                href={item.href}
                className={`relative flex flex-col items-center justify-center gap-0.5 px-0.5 text-center transition-colors ${
                  active ? "text-primary font-semibold" : "text-foreground/65 hover:text-foreground"
                }`}
              >
                {active ? (
                  <span className="bg-primary absolute top-0 h-0.5 w-8 rounded-full" />
                ) : null}
                <Icon className="size-[18px] shrink-0" />
                <span className="max-w-full truncate text-[10px] leading-tight">{t(item.key)}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
