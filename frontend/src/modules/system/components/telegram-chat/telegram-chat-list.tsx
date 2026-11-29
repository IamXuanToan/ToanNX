"use client";

import { ExternalLink, MessageCircle, Send, Trash2, Users } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { ErrorState } from "@/shares/components/errors/error-state";
import { SelectField } from "@/shares/components/common/select-field";
import { StatusBadge } from "@/shares/components/common/status-badge";
import { Button } from "@/shares/components/ui/button";
import { toSafeHttpUrl } from "@/shares/lib/safe-url";

import type { TelegramGroupReplyMode } from "../../types/notification.types";
import { useTelegramChatList } from "./hooks/use-telegram-chat-list";

/**
 * Nơi nhận Telegram: đăng ký nhóm (`startgroup`) hoặc chat riêng với bot (`start`) bằng mã 10 phút → Kiểm tra;
 * gửi thử, xóa.
 *
 * @param props - Quyền.
 * @returns Khối nơi nhận.
 */
export function TelegramChatList({
  canCreate,
  canUpdate = false,
  canDelete,
}: {
  canCreate: boolean;
  canUpdate?: boolean;
  canDelete: boolean;
}) {
  const t = useTranslations("system.notifications.telegramChats");
  const tCommon = useTranslations("common.actions");
  const state = useTelegramChatList(true);
  const chats = (state.chats.data ?? []).filter((chat) => chat.status !== "pending");
  return (
    <section className="space-y-3 rounded-xl border p-4">
      <p className="font-medium">{t("title")}</p>
      {state.chats.isPending ? (
        <p role="status">{t("loading")}</p>
      ) : state.chats.isError ? (
        <ErrorState onRetry={() => state.chats.refetch()} />
      ) : null}
      {state.target ? (
        <p role="status" className="text-muted-foreground text-sm">
          {t(
            state.testStatus.isError
              ? "failed"
              : state.testStatus.data?.status === "SENT"
                ? "sent"
                : ["FAILED", "SKIPPED"].includes(state.testStatus.data?.status ?? "")
                  ? "failed"
                  : "queued",
          )}
        </p>
      ) : null}
      {chats.length ? (
        <ul className="divide-y">
          {chats.map((chat) => {
            const isGroup = chat.chatType === "group" || chat.chatType === "supergroup";
            return (
              <li key={chat.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                <span className="min-w-0 flex-1 truncate">{chat.title || chat.chatId}</span>
                {isGroup && canUpdate ? (
                  <div className="w-56">
                    <SelectField
                      aria-label={t("groupReplyModeLabel")}
                      value={chat.groupReplyMode || "mention_only"}
                      onValueChange={(value) =>
                        state.setGroupReplyMode(chat.id, value as TelegramGroupReplyMode)
                      }
                      options={[
                        { value: "mention_only", label: t("groupReplyModes.mention_only") },
                        { value: "all_messages", label: t("groupReplyModes.all_messages") },
                      ]}
                    />
                  </div>
                ) : null}
                <StatusBadge tone={chat.status === "active" ? "success" : "warning"}>
                  {t(`status.${chat.status}`)}
                </StatusBadge>
                {toSafeHttpUrl(state.telegramUrl, { allowRelative: false }) ? (
                  <AppTooltip content={t("openTelegram")}>
                    <Button variant="outline" size="icon" asChild>
                      <Link
                        href={state.telegramUrl as never}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t("openTelegram")}
                      >
                        <ExternalLink />
                      </Link>
                    </Button>
                  </AppTooltip>
                ) : null}
                <AppTooltip content={t("test")}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t("test")}
                    disabled={
                      (!canCreate && !canUpdate) ||
                      state.busy ||
                      !chat.isActive ||
                      chat.status === "removed"
                    }
                    onClick={() => void state.test(chat.id)}
                  >
                    <Send />
                  </Button>
                </AppTooltip>
                <AppTooltip content={t("remove")}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={t("remove")}
                    disabled={!canDelete || state.busy}
                    onClick={() => state.remove(chat.id)}
                  >
                    <Trash2 />
                  </Button>
                </AppTooltip>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-muted-foreground text-sm">{t("empty")}</p>
      )}
      {state.pending ? (
        <div className="space-y-2 rounded-lg border border-dashed p-3 text-sm">
          <p>{state.expired ? t("expired") : t("pendingHint", { code: state.pending.code })}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="h-10" asChild>
              <Link
                href={(toSafeHttpUrl(state.pending.link, { allowRelative: false }) ?? "#") as never}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink />
                {t("openTelegram")}
              </Link>
            </Button>
            <Button
              type="button"
              disabled={state.busy || state.expired || (!canUpdate && !canCreate)}
              onClick={() => void state.verify()}
            >
              {t("verify")}
            </Button>
            <Button type="button" variant="ghost" className="h-10" onClick={state.cancel}>
              {tCommon("cancel")}
            </Button>
          </div>
        </div>
      ) : canCreate ? (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-10"
            disabled={state.busy}
            onClick={() => void state.start("group")}
          >
            <Users />
            {t("addGroup")}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-10"
            disabled={state.busy}
            onClick={() => void state.start("private")}
          >
            <MessageCircle />
            {t("addPrivate")}
          </Button>
        </div>
      ) : null}
    </section>
  );
}
