"use client";

import { BellRing, MonitorSmartphone } from "lucide-react";
import { useTranslations } from "next-intl";

import { TimestampText } from "@/shares/components/common/timestamp-text";
import { Button } from "@/shares/components/ui/button";
import { StatusBadge } from "@/shares/components/common/status-badge";
import { QueryErrorState } from "@/shares/components/errors/query-error-state";
import { LoadingState } from "@/shares/components/common/loading-state";
import { AppTooltip } from "@/shares/components/common/app-tooltip";

import { usePushDevices } from "../../hooks/use-push-devices";
import { usePushRegistration } from "./hooks/use-push-registration";

/**
 * Hiển thị quyền thông báo và kết quả đồng bộ thiết bị, cho phép thử lại khi lỗi.
 *
 * @param props - Quyền đăng ký thiết bị của người dùng.
 * @param props.canCreate - Cờ quyền `canCreate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @returns Trạng thái trình duyệt, lỗi có thử lại và danh sách thiết bị đã bật.
 */
export function PushDeviceCard({ canCreate }: { canCreate: boolean }) {
  const t = useTranslations("system.notifications.push");
  const tTable = useTranslations("common.table");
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
        <AppTooltip content={!canCreate ? tTable("noPermission") : undefined}>
          <span className="inline-flex" tabIndex={!canCreate ? 0 : undefined}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-10"
              onClick={() => void push.enable()}
              disabled={push.busy || !canCreate}
            >
              <BellRing />
              {t("enable")}
            </Button>
          </span>
        </AppTooltip>
      ) : null}
      {push.error ? (
        <QueryErrorState
          error={push.error}
          onRetry={canCreate ? () => void push.enable() : undefined}
        />
      ) : null}
      {devices.isLoading ? (
        <LoadingState rows={2} />
      ) : devices.error ? (
        <QueryErrorState error={devices.error} onRetry={() => void devices.refetch()} />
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
