"use client";

import { useState } from "react";

import { useNotificationPreferences } from "../../../hooks/use-notification-preferences";
import { useSaveNotificationPreferences } from "../../../hooks/use-save-notification-preferences";
import { useTelegramChats } from "../../../hooks/use-telegram-chats";
import type { NotificationPreferenceInput } from "../../../types/notification.types";

/**
 * Cụm sự kiện từ API và nháp lựa chọn chung, không mất khi đóng/mở cụm; lưu một lần.
 *
 * @param canTelegram - Có quyền xem chat Telegram.
 * @returns Kênh dùng được, nháp, chat, handler.
 */
export function useNotificationPreferenceMatrix(canTelegram: boolean) {
  const preferences = useNotificationPreferences();
  const chats = useTelegramChats(canTelegram);
  const save = useSaveNotificationPreferences();
  const items = preferences.data?.items ?? [];
  const modules = [...new Set(items.map((item) => item.event.module))];
  const groups = modules.map((module) => ({
    module,
    items: items.filter((item) => item.event.module === module),
  }));
  const [edits, setEdits] = useState<Record<string, Partial<NotificationPreferenceInput>>>({});
  const draft: NotificationPreferenceInput[] = (preferences.data?.items ?? []).map((item) => ({
    eventCode: item.event.code,
    inApp: item.inApp,
    push: item.push,
    email: item.email,
    telegramChatIds: item.telegramChatIds,
    ...edits[item.event.code],
  }));
  const activeChatIds = (chats.data ?? [])
    .filter((chat) => chat.status === "active" && chat.isActive)
    .map((chat) => chat.id);
  /**
   * Gộp thay đổi vào nháp riêng của sự kiện, giữ các kênh chưa chỉnh.
   *
   * @param code - Mã sự kiện trong registry.
   * @param patch - Các trường vừa chỉnh, chưa gửi server.
   */
  const update = (code: string, patch: Partial<NotificationPreferenceInput>) =>
    setEdits((current) => ({ ...current, [code]: { ...current[code], ...patch } }));
  return {
    preferences,
    channels: preferences.data?.channels ?? [],
    groups,
    items,
    draft,
    /**
     * Trạng thái ô Telegram của một sự kiện: bật khi gửi tới mọi nơi nhận đang hoạt động, "một phần" khi mới chọn
     * vài nơi (dữ liệu cũ), tắt khi không gửi. Danh sách nơi nhận xem ở khối "Nơi nhận Telegram".
     *
     * @param row - Nháp tùy chọn của sự kiện.
     * @returns True/false hoặc indeterminate khi chỉ chọn một phần nơi nhận đang hoạt động.
     */
    telegramState: (row: NotificationPreferenceInput): boolean | "indeterminate" => {
      const selected = activeChatIds.filter((id) => row.telegramChatIds.includes(id)).length;
      if (selected === 0) return false;
      return selected === activeChatIds.length ? true : "indeterminate";
    },
    hasTelegramChats: activeChatIds.length > 0,
    update,
    /**
     * Bật mọi nơi nhận Telegram đang hoạt động hoặc xóa lựa chọn trong nháp.
     *
     * @param code - Mã sự kiện cần đổi.
     * @param checked - Bật gửi mọi nơi nhận hay tắt gửi Telegram.
     */
    toggleTelegram: (code: string, checked: boolean) =>
      update(code, { telegramChatIds: checked ? activeChatIds : [] }),
    /** Gửi toàn bộ nháp; chỉ xóa thay đổi local sau khi server lưu thành công. */
    save: () =>
      save.mutate(draft, {
        /** Bỏ nháp sau khi mutation đã lưu thành công và làm mới cache. */
        onSuccess: () => setEdits({}),
      }),
    isSaving: save.isPending,
  };
}
