import { SESSION_API_PATHS } from "@/shares/lib/api/session-paths";

/**
 * Endpoint API của module System (tương đối với `env.apiBasePath`, khớp `/api/v1/system/...` ở BE).
 * Tài nguyên CRUD chỉ khai path gốc; `{id}`, `bulk-*`, `history` do `createCrudService` dựng theo router BE.
 */
export const SYSTEM_API_ENDPOINTS = {
  ...SESSION_API_PATHS,
  passwordResetRequest: "/system/auth/password-reset/request",
  passwordResetValidate: "/system/auth/password-reset/validate-token",
  passwordResetConfirm: "/system/auth/password-reset/confirm",
  sendVerificationEmail: "/system/auth/send-verification-email",
  verifyEmail: "/system/auth/verify-email",
  invitation: "/system/auth/invitation",
  acceptInvitation: "/system/auth/accept-invitation",
  /**
   * Dựng endpoint API `socialAuthUrl` từ các định danh được truyền vào.
   *
   * @param provider - Nhà cung cấp được chọn cho thao tác hiện tại.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  socialAuthUrl: (provider: string) => `/system/auth/social/${provider}/url`,
  /**
   * Dựng endpoint API `socialLogin` từ các định danh được truyền vào.
   *
   * @param provider - Nhà cung cấp được chọn cho thao tác hiện tại.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  socialLogin: (provider: string) => `/system/auth/social/${provider}/login`,
  socialAccounts: "/system/auth/social/accounts",
  /**
   * Dựng endpoint API `socialLink` từ các định danh được truyền vào.
   *
   * @param provider - Nhà cung cấp được chọn cho thao tác hiện tại.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  socialLink: (provider: string) => `/system/auth/social/${provider}/link`,
  /**
   * Dựng endpoint API `socialUnlink` từ các định danh được truyền vào.
   *
   * @param provider - Nhà cung cấp được chọn cho thao tác hiện tại.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  socialUnlink: (provider: string) => `/system/auth/social/${provider}/unlink`,
  logoutAll: "/system/auth/logout-all",
  me: "/system/auth/me",
  sessions: "/system/auth/sessions",
  adminSessions: "/system/auth/admin-sessions",
  users: "/system/users",
  /**
   * Điều phối dữ liệu và các tương tác của giao diện `api-endpoints`.
   *
   * @param userId - Khóa chính `userId` dùng để định vị bản ghi liên quan.
   * @returns Trạng thái và các thao tác `api-endpoints`, gồm `toString`, `charAt`, `charCodeAt`, `concat`,
   * `indexOf`, `lastIndexOf`, `localeCompare`, `match`, `replace`, `search`, `slice`, `split`,
   * `substring`, `toLowerCase`, `toLocaleLowerCase`, `toUpperCase`, `toLocaleUpperCase`, `trim`, `length`,
   * `substr`, `valueOf`, `codePointAt`, `includes`, `endsWith`, `normalize`.
   */
  userRoles: (userId: string) => `/system/users/${userId}/roles`,
  roles: "/system/roles",
  /**
   * Dựng endpoint API `rolePermissions` từ các định danh được truyền vào.
   *
   * @param roleId - Khóa chính `roleId` dùng để định vị bản ghi liên quan.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  rolePermissions: (roleId: string) => `/system/roles/${roleId}/permissions`,
  permissions: "/system/permissions",
  attachments: "/system/attachments",
  /**
   * Dựng endpoint API `attachmentVisibility` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  attachmentVisibility: (id: string) => `/system/attachments/${id}/visibility`,
  /**
   * Dựng endpoint API `attachmentContent` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  attachmentContent: (id: string) => `/system/attachments/${id}/content`,
  attachmentFolders: "/system/attachments/folders",
  /**
   * Dựng endpoint API `attachmentFolder` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  attachmentFolder: (id: string) => `/system/attachments/folders/${id}`,
  /**
   * Dựng endpoint API `attachmentFolderDelete` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  attachmentFolderDelete: (id: string) => `/system/attachments/folders/${id}/delete`,
  telegramBot: "/system/telegram/bot",
  telegramBotCheck: "/system/telegram/bot/check",
  telegramChats: "/system/telegram-chats",
  telegramRegister: "/system/telegram-chats/register",
  /**
   * Dựng endpoint API `telegramChatAction` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @param action - Mã thao tác cần thực hiện hoặc hiển thị.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  telegramChatAction: (id: string, action: "verify" | "test" | "test-status") =>
    `/system/telegram-chats/${id}/${action}`,
  notifications: "/system/notifications",
  notificationUnreadCount: "/system/notifications/unread-count",
  notificationReadAll: "/system/notifications/read-all",
  /**
   * Dựng endpoint API `notification` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  notification: (id: string) => `/system/notifications/${id}`,
  /**
   * Dựng endpoint API `notificationRead` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  notificationRead: (id: string) => `/system/notifications/${id}/read`,
  notificationPreferences: "/system/notifications/preferences",
  pushDevices: "/system/notifications/devices",
  /**
   * Dựng endpoint API `pushDevice` từ các định danh được truyền vào.
   *
   * @param token - Token cần đăng ký hoặc xác thực cho thao tác hiện tại.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  pushDevice: (token: string) => `/system/notifications/devices/${encodeURIComponent(token)}`,
  notificationDeliveries: "/system/notification-deliveries",
  /**
   * Dựng endpoint API `notificationDeliveryRetry` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  notificationDeliveryRetry: (id: string) => `/system/notification-deliveries/${id}/retry`,
  announcements: "/system/announcements",
  currencies: "/system/currencies",
  exchangeRates: "/system/exchange-rates",
  exchangeRateResolve: "/system/exchange-rates/resolve",
  exchangeRateFetch: "/system/exchange-rates/fetch",
  webhooks: "/system/webhooks",
  callbacks: "/system/callbacks",
  journalEntries: "/system/journal-entries",
  journalResources: "/system/journal-resources",
  settings: "/system/settings",
  publicSettings: "/system/settings/public",
  emailTemplates: "/system/email-templates",
  /**
   * Dựng endpoint API `emailTemplateDuplicate` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  emailTemplateDuplicate: (id: string) => `/system/email-templates/${id}/duplicate`,
  /**
   * Dựng endpoint API `emailTemplatePreview` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  emailTemplatePreview: (id: string) => `/system/email-templates/${id}/preview`,
  languages: "/system/languages",
  languagesActive: "/system/languages/active",
} as const;
