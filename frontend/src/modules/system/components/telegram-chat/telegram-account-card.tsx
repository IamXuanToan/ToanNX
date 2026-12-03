"use client";

import { ExternalLink, Loader2 } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ConfirmDialog } from "@/shares/components/common/confirm-dialog";
import { ErrorState } from "@/shares/components/errors/error-state";
import { Badge } from "@/shares/components/ui/badge";
import { Button } from "@/shares/components/ui/button";
import { toSafeHttpUrl } from "@/shares/lib/safe-url";
import { ICON_PATHS } from "@/shares/lib/asset-paths";
import { useTelegramAccountCard } from "./hooks/use-telegram-account-card";

/**
 * Một card Telegram ngang hàng với Google/GitHub; xác minh ngay trong card khi liên kết.
 *
 * @returns Cây React hiển thị liên kết Telegram theo dữ liệu và trạng thái hiện tại.
 */
export function TelegramAccountCard() {
  const t = useTranslations("system.notifications.telegramChats");
  const tProfile = useTranslations("system.auth.profile");
  const tCommon = useTranslations("common.actions");
  const state = useTelegramAccountCard();
  if (!state.canRead) return null;
  const loading = state.chats.isPending || state.bot.isPending;
  const safeLink = toSafeHttpUrl(state.pending?.link, { allowRelative: false });
  return (
    <div
      data-testid="telegram-account-card"
      className="border-border/60 bg-background flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="bg-muted/40 border-border/50 flex size-10 shrink-0 items-center justify-center rounded-lg border">
          <Image src={ICON_PATHS.telegram} alt="Telegram" width={20} height={20} />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-foreground text-sm font-semibold">Telegram</span>
            <Badge
              variant="outline"
              className={
                state.connected
                  ? "border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-400"
                  : "text-muted-foreground text-xs"
              }
            >
              {state.connected
                ? tProfile("connected")
                : state.chat
                  ? state.chat.status === "active"
                    ? tProfile("temporarilyDisabled")
                    : t(`status.${state.chat.status}`)
                  : !loading && !state.bot.data?.configured
                    ? tProfile("notConfigured")
                    : tProfile("notConnected")}
            </Badge>
          </div>
          <p className="text-muted-foreground text-xs break-words">
            {loading
              ? t("loading")
              : state.chat
                ? `${state.chat.title || "Telegram"} · ${state.chat.chatId}`
                : t("identityHint")}
          </p>
        </div>
      </div>
      {state.chat ? (
        <Button
          type="button"
          variant="outline"
          className="text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/30 h-10 shrink-0 text-xs"
          disabled={!state.canDelete || state.busy}
          onClick={() => state.setUnlinkOpen(true)}
        >
          {tProfile("disconnect")}
        </Button>
      ) : !state.pending ? (
        <Button
          type="button"
          variant="outline"
          className="h-10 shrink-0 text-xs"
          disabled={
            !state.canCreate ||
            loading ||
            state.busy ||
            state.chats.isError ||
            !state.bot.data?.configured
          }
          onClick={() => void state.start("private")}
        >
          {state.busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          {tProfile("connect")}
        </Button>
      ) : null}
      {state.chats.isError || state.bot.isError ? (
        <div className="basis-full">
          <ErrorState
            onRetry={() => {
              void state.chats.refetch();
              void state.bot.refetch();
            }}
          />
        </div>
      ) : null}
      {state.pending ? (
        <div className="basis-full space-y-2 border-t pt-3 text-sm" role="status">
          <p className="text-muted-foreground">
            {state.expired ? t("expired") : t("verifyAccountHint")}
          </p>
          <div className="flex flex-wrap gap-2">
            {safeLink ? (
              <Button type="button" variant="outline" className="h-10" asChild>
                <Link href={safeLink as never} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="size-4" aria-hidden />
                  {t("openTelegram")}
                </Link>
              </Button>
            ) : null}
            <Button
              type="button"
              className="h-10"
              disabled={state.busy || state.expired || (!state.canCreate && !state.canUpdate)}
              onClick={() => void state.verify()}
            >
              {t("verify")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-10"
              disabled={state.busy}
              onClick={state.cancel}
            >
              {tCommon("cancel")}
            </Button>
          </div>
        </div>
      ) : null}
      <ConfirmDialog
        open={state.unlinkOpen}
        onOpenChange={state.setUnlinkOpen}
        title={tProfile("disconnectConfirmTitle", { provider: "Telegram" })}
        description={t("unlinkAccountDescription")}
        confirmLabel={tProfile("disconnect")}
        onConfirm={state.confirmUnlink}
        isPending={state.busy}
      />
    </div>
  );
}
