"use client";
import { useTranslations } from "next-intl";
import { TelegramBotCard } from "../telegram-bot/telegram-bot-card";
import { SettingTable } from "./setting-table";
import { useSettingPanel } from "./hooks/use-setting-panel";

/** Một màn cài đặt: bot vận hành và bảng tham số; không lặp các cờ đăng nhập ở tab riêng. */
export function SettingPanel({ canUpdate }: { canUpdate: boolean }) {
  const t = useTranslations("system.settings");
  useSettingPanel();
  return (
    <div className="space-y-6">
      <TelegramBotCard canCheck={canUpdate} />
      <section>
        <p className="text-muted-foreground mb-4 text-sm">{t("internalHint")}</p>
        <SettingTable canUpdate={canUpdate} />
      </section>
    </div>
  );
}
