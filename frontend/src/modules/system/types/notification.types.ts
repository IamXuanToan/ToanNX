import type { ListParams } from "@/shares/types/api.types";

/**
 * Các giá trị hợp lệ của thông báo: `PERSONAL`, `SYSTEM`.
 */
export type NotificationScope = "PERSONAL" | "SYSTEM";
/**
 * Các giá trị hợp lệ của thông báo: `INFO`, `WARNING`, `ERROR`.
 */
export type NotificationLevel = "INFO" | "WARNING" | "ERROR";
/**
 * Các giá trị hợp lệ của thông báo: `IN_APP`, `PUSH`, `EMAIL`, `TELEGRAM`.
 */
export type NotificationChannel = "IN_APP" | "PUSH" | "EMAIL" | "TELEGRAM";

/** Một thông báo trong chuông (BE `NotificationResponseSerializer`). */
export type AppNotification = {
  id: string;
  scope: NotificationScope;
  level: NotificationLevel;
  eventCode: string;
  module: string;
  title: string;
  body: string;
  messageKey: string;
  params: Record<string, string | number>;
  link: string;
  data: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
};

/**
 * Dữ liệu gồm `personal`, `system`, dùng trong phần xử lý tương ứng của module.
 */
export type UnreadCount = { personal: number; system: number };

/** Sự kiện người dùng được nhận. */
export type NotificationEvent = {
  code: string;
  module: string;
  name: string;
  description: string;
  scope: NotificationScope;
  defaultLevel: NotificationLevel;
  defaultChannels: NotificationChannel[];
  kind: "business" | "technical";
};

/**
 * Dữ liệu gồm `event`, `inApp`, `push`, `email`, `telegramChatIds`, `inAppLocked`, dùng trong phần xử lý tương ứng của module.
 */
export type NotificationPreferenceItem = {
  event: NotificationEvent;
  inApp: boolean;
  push: boolean;
  email: boolean;
  telegramChatIds: string[];
  inAppLocked: boolean;
};

/**
 * Dữ liệu gồm `channels`, `items`, dùng trong phần xử lý tương ứng của module.
 */
export type NotificationPreferences = {
  channels: NotificationChannel[];
  items: NotificationPreferenceItem[];
};

/**
 * Dữ liệu đầu vào dùng khi gửi thao tác thông báo tới API.
 */
export type NotificationPreferenceInput = {
  eventCode: string;
  inApp: boolean;
  push: boolean;
  email: boolean;
  telegramChatIds: string[];
};

/**
 * Dữ liệu gồm `id`, `label`, `isActive`, `lastSeenAt`, `createdAt`, dùng trong phần xử lý tương ứng của module.
 */
export type PushDevice = {
  id: string;
  label: string;
  isActive: boolean;
  lastSeenAt: string | null;
  createdAt: string;
};

/**
 * Dữ liệu gồm `configured`, `username`, `displayName`, `botUrl`, dùng trong phần xử lý tương ứng của module.
 */
export type TelegramBot = {
  configured: boolean;
  username: string;
  displayName: string;
  botUrl: string;
};

/**
 * Dữ liệu gồm `bot`, `webhookActive`, `webhookUrl`, `lastErrorCode`, dùng trong phần xử lý tương ứng của module.
 */
export type TelegramBotCheck = {
  bot: TelegramBot;
  webhookActive: boolean;
  webhookUrl: string;
  lastErrorCode: string;
};

/**
 * Các giá trị hợp lệ của thông báo: `mention_only`, `all_messages`.
 */
export type TelegramGroupReplyMode = "mention_only" | "all_messages";

/**
 * Dữ liệu gồm `botCanSendMessages`, `botCanReadAllMessages`, `id`, `chatId`, `title`, `chatType`, `status`, `isActive`, `groupReplyMode`, `registrationExpiresAt`, `registrationCode`, `registrationKind`, `deliveryId`, `deliveryStatus`, `lastVerifiedAt`, `lastErrorCode`, dùng trong phần xử lý tương ứng của module.
 */
export type TelegramChat = {
  botCanSendMessages?: boolean | null;
  botCanReadAllMessages?: boolean | null;
  id: string;
  chatId: string | null;
  title: string;
  chatType: string;
  status: "pending" | "active" | "unreachable" | "removed";
  isActive: boolean;
  groupReplyMode: TelegramGroupReplyMode;
  registrationExpiresAt: string | null;
  registrationCode: string | null;
  registrationKind: "group" | "private";
  deliveryId?: string;
  deliveryStatus?: string;
  lastVerifiedAt: string | null;
  lastErrorCode: string;
};

/**
 * Dữ liệu gồm `deliveryId`, `status`, `lastErrorCode`, dùng trong phần xử lý tương ứng của module.
 */
export type TelegramTestStatus = { deliveryId: string; status: string; lastErrorCode: string };

/**
 * Dữ liệu gồm `chat`, `code`, `link`, dùng trong phần xử lý tương ứng của module.
 */
export type TelegramRegistration = { chat: TelegramChat; code: string; link: string };

/**
 * Dữ liệu gồm `id`, `eventCode`, `title`, `level`, `recipientId`, `recipientName`, `channel`, `target`, `status`, `attempts`, `nextAttemptAt`, `lastErrorCode`, `sentAt`, `createdAt`, dùng trong phần xử lý tương ứng của module.
 */
export type NotificationDelivery = {
  id: string;
  eventCode: string;
  title: string;
  level: NotificationLevel;
  recipientId: string;
  recipientName: string;
  channel: NotificationChannel;
  target: string;
  status: "PENDING" | "SENT" | "FAILED" | "SKIPPED";
  attempts: number;
  nextAttemptAt: string | null;
  lastErrorCode: string;
  sentAt: string | null;
  createdAt: string;
};

/**
 * Tham số lọc, tìm kiếm hoặc phân trang của thông báo.
 */
export type NotificationDeliveryFilters = ListParams & { status?: string; channel?: string };

/**
 * Dữ liệu gồm `id`, `title`, `body`, `level`, `link`, `target`, `roleIds`, `expiresAt`, `sentAt`, `recipientCount`, `createdAt`, dùng trong phần xử lý tương ứng của module.
 */
export type SystemAnnouncement = {
  id: string;
  title: string;
  body: string;
  level: NotificationLevel;
  link: string;
  target: "ALL" | "ROLES";
  roleIds: string[];
  expiresAt: string | null;
  sentAt: string | null;
  recipientCount: number;
  createdAt: string;
};

/**
 * Dữ liệu đầu vào dùng khi gửi thao tác thông báo tới API.
 */
export type SystemAnnouncementInput = {
  title: string;
  body: string;
  level: NotificationLevel;
  link: string;
  target: "ALL" | "ROLES";
  roleIds: string[];
  expiresAt: string | null;
};
