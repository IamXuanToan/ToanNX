"use client";

import { ExternalLink, MessageCircle, Send, ShieldCheck, Trash2, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { ICON_PATHS } from "@/shares/lib/asset-paths";

import { Link } from "@/i18n/navigation";
import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { ConfirmDialog } from "@/shares/components/common/confirm-dialog";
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
 * @param props.canCreate - Cờ quyền `canCreate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.canUpdate - Cờ quyền `canUpdate` đã được caller phân giải để bật hoặc khóa thao tác tương ứng. Mặc định `false`.
 * @param props.canDelete - Cờ quyền `canDelete` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @param props.kind - Loại tài nguyên hoặc biến thể hiển thị. Mặc định `"all"`.
 * @returns Khối nơi nhận.
 */
export function TelegramChatList({
  canCreate,
  canUpdate = false,
  canDelete,
  kind = "all",
}: {
  canCreate: boolean;
  canUpdate?: boolean;
  canDelete: boolean;
  kind?: "all" | "group" | "private";
}) {
  const t = useTranslations("system.notifications.telegramChats");
  const tCommon = useTranslations("common.actions");
  const state = useTelegramChatList(true, kind);
  const chats = (state.chats.data ?? []).filter(
    (chat) =>
      chat.status !== "pending" &&
      (kind === "all" ||
        (kind === "private" ? chat.chatType === "private" : chat.chatType !== "private")),
  );
  return (
    <section className="space-y-3 rounded-xl border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 basis-full items-start gap-3 sm:flex-1 sm:basis-auto">
          <div className="bg-muted flex size-10 shrink-0 items-center justify-center rounded-xl">
            <Image src={ICON_PATHS.telegram} alt="" width={24} height={24} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">
              {t(kind === "private" ? "accountTitle" : "title")}
            </h3>
            <p className="text-muted-foreground mt-1 text-xs leading-relaxed">
              {t(kind === "private" ? "accountHint" : "groupHint")}
            </p>
          </div>
        </div>
        {!state.pending && canCreate && kind !== "private" ? (
          <Button
            type="button"
            variant="outline"
            className="h-10"
            disabled={state.busy || state.chats.isPending || state.chats.isError}
            onClick={() => void state.start("group")}
          >
            <Users className="size-4" aria-hidden />
            {t("addGroup")}
          </Button>
        ) : null}
      </div>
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
                <span className="min-w-0 basis-full font-medium break-words sm:flex-1 sm:basis-auto">
                  {chat.title || chat.chatId}
                </span>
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
                        {
                          value: "all_messages",
                          label: t("groupReplyModes.all_messages"),
                          disabled:
                            chat.botCanReadAllMessages !== true || chat.botCanSendMessages !== true,
                        },
                      ]}
                    />
                  </div>
                ) : null}
                {isGroup ? (
                  <div className="text-muted-foreground basis-full text-xs">
                    {t(
                      chat.botCanSendMessages === true
                        ? "canSend"
                        : chat.botCanSendMessages === false
                          ? "cannotSend"
                          : "permissionsUnknown",
                    )}
                    {chat.botCanReadAllMessages !== true
                      ? ` · ${t("privacyHint")}`
                      : ` · ${t("canReadAll")}`}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="ml-2 h-10"
                      disabled={!canUpdate || state.busy}
                      onClick={() => state.checkPermissions(chat.id)}
                    >
                      <ShieldCheck className="size-4" aria-hidden />
                      {t("checkPermissions")}
                    </Button>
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
                    onClick={() => state.setRemovingChat(chat)}
                  >
                    <Trash2 />
                  </Button>
                </AppTooltip>
              </li>
            );
          })}
        </ul>
      ) : !state.chats.isPending && !state.chats.isError ? (
        <p className="text-muted-foreground bg-muted/40 rounded-lg px-3 py-2 text-xs">
          {t("emptyGroupHint")}
        </p>
      ) : null}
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
      ) : canCreate && kind !== "group" ? (
        <div className="flex flex-wrap gap-2">
          {!chats.some((chat) => chat.status === "active") ? (
            <Button
              type="button"
              variant="outline"
              className="h-10"
              disabled={state.busy || state.chats.isPending || state.chats.isError}
              onClick={() => void state.start("private")}
            >
              <MessageCircle />
              {t("addPrivate")}
            </Button>
          ) : null}
        </div>
      ) : null}
      <ConfirmDialog
        open={Boolean(state.removingChat)}
        onOpenChange={(open) => !open && state.setRemovingChat(null)}
        title={t("removeGroupTitle")}
        description={t("removeGroupDescription", {
          name: state.removingChat?.title || state.removingChat?.chatId || "Telegram",
        })}
        confirmLabel={t("remove")}
        onConfirm={state.confirmRemove}
        isPending={state.busy}
      />
    </section>
  );
}
