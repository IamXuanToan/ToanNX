"use client";

import { getSyncedNow } from "@/shares/lib/server-time";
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

/**
 * Khôi phục đăng ký từ API, theo dõi kết quả gửi thử và khóa thao tác trùng.
 *
 * @param enabled - Cờ cho phép kích hoạt truy vấn hoặc thao tác.
 * @param kind - Loại tài nguyên hoặc biến thể hiển thị. Mặc định `"all"`.
 * @returns Trạng thái và các thao tác liên kết Telegram, gồm `chats`, `bot`, `telegramUrl`, `pending`,
 * `target`, `removingChat`, `setRemovingChat`, `confirmRemove`, `testStatus`, `busy`, `expired`, `start`,
 * `verify`, `checkPermissions`, `test`, `setGroupReplyMode`, `remove`, `cancel`.
 */
export function useTelegramChatList(enabled: boolean, kind: "all" | "group" | "private" = "all") {
  const [now, setNow] = useState(() => getSyncedNow().getTime());
  useEffect(() => {
    const timer = setInterval(() => setNow(getSyncedNow().getTime()), 5000);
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
    /**
     * Xóa thiết bị hoặc liên kết được chọn sau khi người dùng xác nhận.
     */
    confirmRemove: () => {
      if (removingChat)
        remove.mutate(removingChat.id, {
          /**
           * Đồng bộ trạng thái giao diện sau khi mutation hoàn tất thành công.
           */
          onSuccess: () => setRemovingChat(null),
        });
    },
    testStatus,
    busy: register.isPending || action.isPending || update.isPending || remove.isPending,
    expired:
      !!activePending?.chat.registrationExpiresAt &&
      Date.parse(activePending.chat.registrationExpiresAt) <= now,
    /**
     * Khởi tạo luồng liên kết hoặc xác minh cho cấu hình hiện tại.
     *
     * @param kind - Loại tài nguyên hoặc biến thể hiển thị.
     */
    start: async (kind: "group" | "private") => {
      try {
        setRegistration(await register.mutateAsync(kind));
      } catch {
        /* Mutation hiển thị lỗi. */
      }
    },
    /**
     * Kiểm mã hoặc trạng thái xác minh và cập nhật liên kết.
     */
    verify: async () => {
      if (!activePending) return;
      try {
        const chat = await action.mutateAsync({ id: activePending.chat.id, action: "verify" });
        if (chat.status !== "pending") setRegistration(null);
      } catch {
        /* Giữ liên kết khi xác minh chưa thành công. */
      }
    },
    /**
     * Đọc quyền của Bot hoặc tài nguyên tích hợp để hiển thị khả năng hoạt động.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
    checkPermissions: (id: string) => action.mutate({ id, action: "verify" }),
    /**
     * Kiểm dữ liệu hoặc trạng thái kết nối và cập nhật kết quả hiển thị.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     */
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
    /**
     * Cập nhật chế độ trả lời trong nhóm cho liên kết Telegram.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     * @param groupReplyMode - Chế độ phản hồi trong nhóm Telegram.
     */
    setGroupReplyMode: (id: string, groupReplyMode: TelegramGroupReplyMode) =>
      update.mutate({ id, groupReplyMode }),
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     * @param onSuccess - Callback sau khi thao tác hoàn tất thành công.
     */
    remove: (id: string, onSuccess?: () => void) => remove.mutate(id, { onSuccess }),
    /**
     * Kiểm điều kiện `cancel` trước khi dùng giá trị hoặc cho phép thao tác liên kết Telegram.
     */
    cancel: () => {
      setDismissed(activePending?.chat.id ?? null);
      setRegistration(null);
    },
  };
}
