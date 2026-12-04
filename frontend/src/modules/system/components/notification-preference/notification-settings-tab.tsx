"use client";

import { useTranslations } from "next-intl";

import { usePermission } from "../../hooks/use-permission";
import { useTelegramBot } from "../../hooks/use-telegram-bot";
import { NOTIFICATION_PREFERENCE_PERMISSIONS } from "../../permissions/notification-preference-permission";
import { PUSH_DEVICE_PERMISSIONS } from "../../permissions/push-device-permission";
import { TELEGRAM_CHAT_PERMISSIONS } from "../../permissions/telegram-chat-permission";
import { PushDeviceCard } from "../push-device/push-device-card";
import { TelegramChatList } from "../telegram-chat/telegram-chat-list";
import { NotificationPreferenceMatrix } from "./notification-preference-matrix";

/**
 * Tab "Thông báo": thiết bị trình duyệt, nhóm nhận Telegram và bảng tùy chọn sự kiện × kênh.
 *
 * @returns Nội dung tab cài đặt thông báo.
 */
export function NotificationSettingsTab() {
  const t = useTranslations("system.notifications.settings");

  const canPreference = usePermission(NOTIFICATION_PREFERENCE_PERMISSIONS.read);
  const canPreferenceUpdate = usePermission(NOTIFICATION_PREFERENCE_PERMISSIONS.update);
  const canPushRead = usePermission(PUSH_DEVICE_PERMISSIONS.read);
  const canPushCreate = usePermission(PUSH_DEVICE_PERMISSIONS.create);
  const canChats = usePermission(TELEGRAM_CHAT_PERMISSIONS.read);
  const canChatCreate = usePermission(TELEGRAM_CHAT_PERMISSIONS.create);
  const canChatUpdate = usePermission(TELEGRAM_CHAT_PERMISSIONS.update);
  const canChatDelete = usePermission(TELEGRAM_CHAT_PERMISSIONS.delete);

  const bot = useTelegramBot(canChats);
  const botConfigured = Boolean(bot.data?.configured);

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold">{t("channelsTitle")}</h3>
      {canPushRead ? <PushDeviceCard canCreate={canPushCreate} /> : null}
      {canChats && botConfigured ? (
        <TelegramChatList
          kind="group"
          canCreate={canChatCreate}
          canUpdate={canChatUpdate}
          canDelete={canChatDelete}
        />
      ) : null}
      {canPreference ? (
        <NotificationPreferenceMatrix
          canUpdate={canPreferenceUpdate}
          canTelegram={canChats && botConfigured}
        />
      ) : null}
    </div>
  );
}
