import { createResourceKeys } from "@/shares/lib/api/resource-keys";

import type { AttachmentFilters } from "../types/attachment.types";

/** Phạm vi chung của query key module System (invalidate cả module bằng `["system"]`). */
export const SYSTEM_SCOPE = "system";

const users = createResourceKeys(SYSTEM_SCOPE, "users");
const journalEntries = createResourceKeys(SYSTEM_SCOPE, "journal");

/** Query key của người dùng. */
export const accountKeys = {
  all: users.all,
  /**
   * Khóa danh sách người dùng theo bộ lọc.
   *
   * @param filters - Bộ lọc danh sách.
   * @returns Tuple query key giữ kiểu literal.
   */
  users: (filters: object) => users.list(filters),
  /**
   * Khóa chi tiết người dùng.
   *
   * @param id - ID người dùng.
   * @returns Tuple query key giữ kiểu literal.
   */
  user: (id: string) => users.detail(id),
  /**
   * Khóa lịch sử người dùng.
   *
   * @param id - ID người dùng.
   * @returns Tuple query key giữ kiểu literal.
   */
  userHistory: (id: string) => users.history(id),
};

/** Query key của đăng nhập và phiên (người dùng hiện tại, quản trị phiên). */
export const authKeys = {
  all: [SYSTEM_SCOPE, "auth"] as const,
  /**
   * Khóa hồ sơ phiên hiện tại.
   *
   * @returns Tuple query key giữ kiểu literal.
   */
  me: () => [...authKeys.all, "me"] as const,
  /**
   * Khóa các liên kết mạng xã hội của người dùng hiện tại.
   *
   * @returns Tuple query key giữ kiểu literal.
   */
  socialAccounts: () => [...authKeys.all, "social-accounts"] as const,
  /**
   * Khóa danh sách phiên quản trị.
   *
   * @param filters - Bộ lọc tùy chọn.
   * @returns Tuple query key giữ kiểu literal.
   */
  adminSessions: (filters?: object) =>
    [...authKeys.all, "admin-sessions", ...(filters ? [filters] : [])] as const,
  /**
   * Khóa danh mục chủ phiên quản trị.
   *
   * @returns Tuple query key giữ kiểu literal.
   */
  adminSessionUsers: () => [...authKeys.all, "admin-session-users"] as const,
};

/** Query key của vai trò, quyền và vai trò của người dùng. */
export const iamKeys = {
  all: [SYSTEM_SCOPE, "iam"] as const,
  /**
   * Khóa vai trò được gán cho người dùng.
   *
   * @param userId - ID người dùng.
   * @returns Tuple query key giữ kiểu literal.
   */
  userRoles: (userId: string) => [...iamKeys.all, "user-roles", userId] as const,
  /**
   * Khóa danh sách vai trò theo bộ lọc.
   *
   * @param filters - Bộ lọc vai trò.
   * @returns Tuple query key giữ kiểu literal.
   */
  roles: (filters: object) => [...iamKeys.all, "roles", filters] as const,
  /**
   * Khóa vai trò dùng trong ô chọn.
   *
   * @returns Tuple query key giữ kiểu literal.
   */
  roleOptions: () => [...iamKeys.all, "role-options"] as const,
  /**
   * Khóa chi tiết vai trò.
   *
   * @param id - ID vai trò.
   * @returns Tuple query key giữ kiểu literal.
   */
  role: (id: string) => [...iamKeys.all, "role", id] as const,
  /**
   * Khóa danh mục quyền IAM.
   *
   * @returns Tuple query key giữ kiểu literal.
   */
  permissions: () => [...iamKeys.all, "permissions"] as const,
};

/** Query key của thư viện file, dùng lại ở bộ chọn ảnh. */
export const attachmentKeys = {
  all: [SYSTEM_SCOPE, "attachments"] as const,
  /**
   * Khóa kiểm quyền mở tệp; tách khỏi dữ liệu chi tiết của thư viện.
   *
   * @param id - ID tệp cần mở.
   * @returns Tuple query key dành cho lần kiểm quyền theo ID.
   */
  access: (id: string) => [...attachmentKeys.all, "access", id] as const,
  /**
   * Khóa thư mục theo phạm vi chủ sở hữu.
   *
   * @param scope - Danh sách ID owner hoặc bỏ trống.
   * @returns Tuple query key giữ kiểu literal.
   */
  folders: (scope?: readonly string[]) => [...attachmentKeys.all, "folders", scope ?? []] as const,
  /**
   * Tiền tố làm mới mọi danh sách tệp.
   *
   * @returns Tuple query key giữ kiểu literal.
   */
  lists: () => [...attachmentKeys.all, "list"] as const,
  /**
   * Khóa danh sách tệp theo bộ lọc.
   *
   * @param filters - Bộ lọc thư viện.
   * @returns Tuple query key giữ kiểu literal.
   */
  list: (filters: AttachmentFilters) => [...attachmentKeys.lists(), filters] as const,
};

/** Query key của nhật ký thay đổi; `all` bao cả danh mục tài nguyên và lịch sử từng bản ghi. */
export const journalKeys = {
  all: journalEntries.all,
  /**
   * Khóa danh sách nhật ký.
   *
   * @param filters - Bộ lọc nhật ký.
   * @returns Tuple query key giữ kiểu literal.
   */
  entries: (filters: object) => journalEntries.list(filters),
  /**
   * Khóa chi tiết nhật ký.
   *
   * @param id - ID nhật ký.
   * @returns Tuple query key giữ kiểu literal.
   */
  entry: (id: string) => journalEntries.detail(id),
  /**
   * Khóa danh mục tài nguyên có lịch sử.
   *
   * @returns Tuple query key giữ kiểu literal.
   */
  resources: () => [...journalEntries.all, "resources"] as const,
  /**
   * Khóa lịch sử bản ghi theo endpoint tài nguyên.
   *
   * @param path - Endpoint lịch sử.
   * @returns Tuple query key giữ kiểu literal.
   */
  record: (path: string) => [...journalEntries.all, "record", path] as const,
};

const settings = createResourceKeys(SYSTEM_SCOPE, "settings");

/** Query key của cấu hình hệ thống. */
export const settingKeys = {
  ...settings,
  /**
   * Khóa cấu hình công khai.
   *
   * @returns Tuple query key giữ kiểu literal.
   */
  public: () => [...settings.all, "public"] as const,
};

/** Query key của mẫu email (`EmailTemplate`). */
const baseEmailTemplateKeys = createResourceKeys(SYSTEM_SCOPE, "email-templates");

/** Query key mẫu email cho cả Admin và Portal. */
export const emailTemplateKeys = {
  ...baseEmailTemplateKeys,
  /**
   * Khóa chi tiết Portal tách khỏi cache quản trị.
   *
   * @param id - ID mẫu email.
   * @returns Tuple query key giữ kiểu literal.
   */
  portalDetail: (id: string) =>
    [...baseEmailTemplateKeys.detail(id), { portalOnly: true }] as const,
};

const baseLanguageKeys = createResourceKeys(SYSTEM_SCOPE, "languages");

/** Query key của danh mục ngôn ngữ (`Language`). */
export const languageKeys = {
  ...baseLanguageKeys,
  /**
   * Khóa danh mục ngôn ngữ đang hoạt động.
   *
   * @returns Tuple query key giữ kiểu literal.
   */
  active: () => [...baseLanguageKeys.all, "active"] as const,
};

/** Query key phần Thông báo (chuông, tùy chọn, thiết bị, Telegram, nhật ký gửi, thông báo hệ thống). */
export const notificationKeys = {
  all: [SYSTEM_SCOPE, "notifications"] as const,
  /**
   * Khóa thông báo theo phạm vi cá nhân hoặc hệ thống.
   *
   * @param scope - Phạm vi thông báo.
   * @returns Tuple query key giữ kiểu literal.
   */
  bell: (scope: string) => [...notificationKeys.all, "bell", scope] as const,
  /**
   * Khóa số thông báo chưa đọc.
   *
   * @returns Tuple query key giữ kiểu literal.
   */
  unreadCount: () => [...notificationKeys.all, "unread-count"] as const,
  /**
   * Khóa tùy chọn nhận thông báo.
   *
   * @returns Tuple query key giữ kiểu literal.
   */
  preferences: () => [...notificationKeys.all, "preferences"] as const,
  /**
   * Khóa thiết bị nhận thông báo trình duyệt.
   *
   * @returns Tuple query key giữ kiểu literal.
   */
  devices: () => [...notificationKeys.all, "devices"] as const,
  /**
   * Khóa thông tin bot Telegram chung.
   *
   * @returns Tuple query key giữ kiểu literal.
   */
  telegramBot: () => [...notificationKeys.all, "telegram-bot"] as const,
  /**
   * Khóa lượt kiểm tra gửi Telegram.
   *
   * @param chatId - ID chat.
   * @param deliveryId - ID lượt gửi.
   * @returns Tuple query key giữ kiểu literal.
   */
  telegramTest: (chatId: string, deliveryId: string) =>
    [...notificationKeys.all, "telegram-test", chatId, deliveryId] as const,
  /**
   * Khóa danh sách chat Telegram của người dùng.
   *
   * @returns Tuple query key giữ kiểu literal.
   */
  chats: () => [...notificationKeys.all, "chats"] as const,
  deliveries: createResourceKeys(SYSTEM_SCOPE, "notification-deliveries"),
  announcements: createResourceKeys(SYSTEM_SCOPE, "announcements"),
};

/** Query key tiền tệ và tỷ giá. */
export const currencyKeys = {
  currencies: createResourceKeys(SYSTEM_SCOPE, "currencies"),
  rates: createResourceKeys(SYSTEM_SCOPE, "exchange-rates"),
  /**
   * Khóa phân giải tỷ giá theo tiền tệ và ngày.
   *
   * @param currencyId - ID tiền tệ.
   * @param date - Ngày cần tỷ giá.
   * @returns Tuple query key giữ kiểu literal.
   */
  resolve: (currencyId: string, date: string) =>
    [...currencyKeys.rates.all, "resolve", currencyId, date] as const,
};

/** Query key danh mục webhook. */
export const webhookKeys = {
  all: [SYSTEM_SCOPE, "webhooks"] as const,
};

/** Query key danh mục callback. */
export const callbackKeys = {
  all: [SYSTEM_SCOPE, "callbacks"] as const,
};
