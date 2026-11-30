"use client";

import { useTranslations } from "next-intl";
import { Checkbox } from "@/shares/components/ui/checkbox";
import { Label } from "@/shares/components/ui/label";
import type {
  NotificationChannel,
  NotificationPreferenceInput,
  NotificationPreferenceItem,
} from "../../types/notification.types";

/** Một sự kiện với nhãn kênh có thể bấm; mobile tự xuống hàng, không cuộn bảng ngang. */
export function NotificationPreferenceRow({
  item,
  row,
  channels,
  canUpdate,
  canTelegram,
  hasTelegramChats,
  telegramState,
  onChange,
  onTelegramChange,
}: {
  item: NotificationPreferenceItem;
  row: NotificationPreferenceInput;
  channels: NotificationChannel[];
  canUpdate: boolean;
  canTelegram: boolean;
  hasTelegramChats: boolean;
  telegramState: boolean | "indeterminate";
  onChange: (patch: Partial<NotificationPreferenceInput>) => void;
  onTelegramChange: (checked: boolean) => void;
}) {
  const t = useTranslations("system.notifications.preferences");
  const options = [
    {
      key: "inApp",
      label: t("inApp"),
      checked: row.inApp,
      locked: item.inAppLocked,
      visible: true,
      change: (checked: boolean) => onChange({ inApp: checked }),
    },
    {
      key: "push",
      label: t("push"),
      checked: row.push,
      locked: false,
      visible: channels.includes("PUSH"),
      change: (checked: boolean) => onChange({ push: checked }),
    },
    {
      key: "email",
      label: t("email"),
      checked: row.email,
      locked: false,
      visible: channels.includes("EMAIL"),
      change: (checked: boolean) => onChange({ email: checked }),
    },
    {
      key: "telegram",
      label: t("telegram"),
      checked: telegramState,
      locked: !hasTelegramChats,
      visible: canTelegram && channels.includes("TELEGRAM"),
      change: onTelegramChange,
    },
  ];
  return (
    <div className="space-y-2 px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <div className="text-sm font-medium">{item.event.name}</div>
        {item.event.kind === "technical" ? (
          <span className="text-foreground bg-muted rounded-md px-1.5 py-0.5 text-xs">
            {t("technicalLabel")}
          </span>
        ) : null}
      </div>
      {item.event.description ? (
        <div className="text-muted-foreground text-xs leading-relaxed">
          {item.event.description}
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 sm:flex sm:flex-wrap sm:gap-x-5">
        {options
          .filter((option) => option.visible)
          .map((option) => (
            <Label
              key={option.key}
              className="min-h-10 cursor-pointer gap-2 text-xs font-normal has-disabled:cursor-not-allowed has-disabled:opacity-60"
            >
              <Checkbox
                checked={option.checked}
                disabled={!canUpdate || option.locked}
                onCheckedChange={(checked) => option.change(checked === true)}
                aria-label={`${item.event.name}: ${option.label}`}
              />
              {option.label}
            </Label>
          ))}
      </div>
    </div>
  );
}
