"use client";
import { useEffect, useState } from "react";
import { useDeleteTelegramChat } from "../../../hooks/use-delete-telegram-chat";
import { useRegisterTelegramChat } from "../../../hooks/use-register-telegram-chat";
import { useTelegramChatAction } from "../../../hooks/use-telegram-chat-action";
import { useTelegramChats } from "../../../hooks/use-telegram-chats";
import { useTelegramBot } from "../../../hooks/use-telegram-bot";
import { useTelegramTestStatus } from "../../../hooks/use-telegram-test-status";
import { useUpdateTelegramChat } from "../../../hooks/use-update-telegram-chat";
import type {
  TelegramGroupReplyMode,
  TelegramChat,
  TelegramRegistration,
} from "../../../types/notification.types";

/** Khôi phục đăng ký từ API, theo dõi kết quả gửi thử và khóa thao tác trùng. */
export function useTelegramChatList(enabled: boolean, kind: "all" | "group" | "private" = "all") {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);
  const chats = useTelegramChats(enabled);
  const bot = useTelegramBot(enabled);
  const register = useRegisterTelegramChat();
  const action = useTelegramChatAction();
  const update = useUpdateTelegramChat();
  const remove = useDeleteTelegramChat();
  const [registration, setRegistration] = useState<TelegramRegistration | null>(null);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [target, setTarget] = useState<{ chatId: string; deliveryId: string } | null>(null);
  const [removingChat, setRemovingChat] = useState<TelegramChat | null>(null);
  const testStatus = useTelegramTestStatus(target);
  const saved = chats.data?.find(
    (chat) =>
      chat.status === "pending" &&
      chat.id !== dismissed &&
      (kind === "all" || chat.registrationKind === kind),
  );
  const pending =
    registration ??
    (saved?.registrationCode && bot.data?.username
      ? {
          chat: saved,
          code: saved.registrationCode,
          link: `https://t.me/${bot.data.username}?${saved.registrationKind === "private" ? "start" : "startgroup"}=${saved.registrationCode}`,
        }
      : null);
  const activePending =
    pending &&
    (chats.data?.some((chat) => chat.id === pending.chat.id && chat.status !== "pending") ||
      (registration &&
        chats.isSuccess &&
        !chats.isFetching &&
        chats.dataUpdatedAt > register.submittedAt &&
        !chats.data.some((chat) => chat.id === pending.chat.id)))
      ? null
      : pending;
  return {
    chats,
    bot,
    telegramUrl: bot.data?.botUrl,
    pending: activePending,
    target,
    removingChat,
    setRemovingChat,
    confirmRemove: () => {
      if (removingChat) remove.mutate(removingChat.id, { onSuccess: () => setRemovingChat(null) });
    },
    testStatus,
    busy: register.isPending || action.isPending || update.isPending || remove.isPending,
    expired:
      !!activePending?.chat.registrationExpiresAt &&
      Date.parse(activePending.chat.registrationExpiresAt) <= now,
    start: async (kind: "group" | "private") => {
      try {
        setRegistration(await register.mutateAsync(kind));
      } catch {
        /* Mutation hiển thị lỗi. */
      }
    },
    verify: async () => {
      if (!activePending) return;
      try {
        const chat = await action.mutateAsync({ id: activePending.chat.id, action: "verify" });
        if (chat.status !== "pending") setRegistration(null);
      } catch {
        /* Giữ liên kết khi xác minh chưa thành công. */
      }
    },
    checkPermissions: (id: string) => action.mutate({ id, action: "verify" }),
    test: async (id: string) => {
      try {
        const chat = await action.mutateAsync({
          id,
          action: "test",
          idempotencyKey: crypto.randomUUID(),
        });
        if (chat.deliveryId) setTarget({ chatId: id, deliveryId: chat.deliveryId });
      } catch {
        /* Mutation hiển thị lỗi. */
      }
    },
    setGroupReplyMode: (id: string, groupReplyMode: TelegramGroupReplyMode) =>
      update.mutate({ id, groupReplyMode }),
    remove: (id: string, onSuccess?: () => void) => remove.mutate(id, { onSuccess }),
    cancel: () => {
      setDismissed(activePending?.chat.id ?? null);
      setRegistration(null);
    },
  };
}
