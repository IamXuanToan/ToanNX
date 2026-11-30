"use client";

import { BellRing, MonitorSmartphone } from "lucide-react";
import { useTranslations } from "next-intl";

import { TimestampText } from "@/shares/components/common/timestamp-text";
import { Button } from "@/shares/components/ui/button";
import { StatusBadge } from "@/shares/components/common/status-badge";

import { usePushDevices } from "../../hooks/use-push-devices";
import { usePushRegistration } from "./hooks/use-push-registration";

/** @param props - Có quyền đăng ký. @returns Trạng thái thông báo trình duyệt + thiết bị đã bật. */
export function PushDeviceCard({ canCreate }: { canCreate: boolean }) {
  const t = useTranslations("system.notifications.push");
  const push = usePushRegistration(canCreate);
  const devices = usePushDevices();
  return (
    <section className="space-y-3 rounded-xl border p-4">
      <div className="flex items-start gap-3">
        <div className="bg-muted flex size-10 shrink-0 items-center justify-center rounded-xl">
          <MonitorSmartphone className="size-5" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold">{t("title")}</h3>
            <StatusBadge
              tone={push.permission === "granted" ? "success" : "neutral"}
              className={push.permission === "granted" ? undefined : "text-foreground"}
            >
              {t(
                push.permission === "granted"
                  ? "enabledBadge"
                  : push.permission === "denied"
                    ? "blockedBadge"
                    : "disabledBadge",
              )}
            </StatusBadge>
          </div>
          <p className="text-muted-foreground mt-1 text-xs leading-relaxed">{t("hint")}</p>
        </div>
      </div>
      {!push.supported || push.permission === "denied" ? (
        <p className="text-muted-foreground text-xs leading-relaxed">
          {!push.supported ? t("unsupported") : t("denied")}
        </p>
      ) : null}
      {push.supported && push.permission === "default" ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-10"
          onClick={() => void push.enable()}
          disabled={push.busy}
        >
          <BellRing />
          {t("enable")}
        </Button>
      ) : null}
      {devices.data?.length ? (
        <ul className="space-y-2 border-t pt-3 text-xs">
          {devices.data.map((device) => (
            <li key={device.id} className="flex flex-wrap justify-between gap-2">
              <span>{device.label || "—"}</span>
              <span className="text-muted-foreground">
                {device.lastSeenAt ? <TimestampText value={device.lastSeenAt} /> : ""}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
