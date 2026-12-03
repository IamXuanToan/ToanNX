"use client";

import { useState } from "react";
import { usePermission } from "../../../hooks/use-permission";
import { TELEGRAM_CHAT_PERMISSIONS } from "../../../permissions/telegram-chat-permission";
import { useTelegramChatList } from "./use-telegram-chat-list";

/**
 * Card định danh Telegram dùng cùng danh sách tài khoản liên kết Google/GitHub.
 *
 * @returns Trạng thái và các thao tác liên kết Telegram, gồm `canRead`, `canCreate`, `canUpdate`,
 * `canDelete`, `chat`, `connected`, `unlinkOpen`, `setUnlinkOpen`, `confirmUnlink`, `chats`, `bot`,
 * `telegramUrl`, `pending`, `target`, `removingChat`, `setRemovingChat`, `confirmRemove`, `testStatus`,
 * `busy`, `expired`, `start`, `verify`, `checkPermissions`, `test`, `setGroupReplyMode`.
 */
export function useTelegramAccountCard() {
  const canRead = usePermission(TELEGRAM_CHAT_PERMISSIONS.read);
  const canCreate = usePermission(TELEGRAM_CHAT_PERMISSIONS.create);
  const canUpdate = usePermission(TELEGRAM_CHAT_PERMISSIONS.update);
  const canDelete = usePermission(TELEGRAM_CHAT_PERMISSIONS.delete);
  const state = useTelegramChatList(canRead, "private");
  const [unlinkOpen, setUnlinkOpen] = useState(false);
  const chat = state.chats.data?.find(
    (item) => item.chatType === "private" && item.status !== "pending",
  );
  return {
    ...state,
    canRead,
    canCreate,
    canUpdate,
    canDelete,
    chat,
    connected: chat?.status === "active" && chat.isActive,
    unlinkOpen,
    setUnlinkOpen,
    /**
     * Hủy liên kết tài khoản xã hội sau khi người dùng xác nhận.
     */
    confirmUnlink: () => {
      if (chat) state.remove(chat.id, () => setUnlinkOpen(false));
    },
  };
}
