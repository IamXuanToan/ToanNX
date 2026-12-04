/** Endpoint API của module Workspace (tương đối với `env.apiBasePath`, khớp `/api/v1/workspace/...`). */
export const WORKSPACE_API_ENDPOINTS = {
  subscriptionProviders: "/workspace/subscription-providers",
  /**
   * Dựng endpoint API `subscriptionProviderReplace` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  subscriptionProviderReplace: (id: string) => `/workspace/subscription-providers/${id}/replace`,
  workspaceOptions: "/workspace/workspace-options",
  /**
   * Dựng endpoint API `workspaceOptionReplace` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  workspaceOptionReplace: (id: string) => `/workspace/workspace-options/${id}/replace`,
  assets: "/workspace/assets",
  warrantyClaims: "/workspace/warranty-claims",
  subscriptions: "/workspace/subscriptions",
  /**
   * Dựng endpoint API `subscriptionRenew` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  subscriptionRenew: (id: string) => `/workspace/subscriptions/${id}/renew`,
  subscriptionPayments: "/workspace/subscription-payments",
  vaultItems: "/workspace/vault-items",
  /**
   * Dựng endpoint API `vaultItemReveal` từ các định danh được truyền vào.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  vaultItemReveal: (id: string) => `/workspace/vault-items/${id}/reveal`,
  reminders: "/workspace/reminders",
  reminderTopics: "/workspace/reminder-topics",
  settings: "/workspace/settings",
  /**
   * Dựng endpoint API `settingsByOwner` từ các định danh được truyền vào.
   *
   * @param ownerId - Khóa chính chủ sở hữu được dùng làm bộ lọc hoặc dữ liệu thao tác.
   * @returns Chuỗi endpoint API, có ghép các định danh đã cung cấp vào đúng vị trí đường dẫn.
   */
  settingsByOwner: (ownerId: string) => `/workspace/settings/${ownerId}`,
  dashboardSummary: "/workspace/dashboard/summary",
  calendar: "/workspace/calendar",
  calendarConvertDate: "/workspace/calendar/convert-date",
  assistantChat: "/workspace/assistant/chat",
  assistantConfig: "/workspace/assistant/config",
  assistantModels: "/workspace/assistant/models",
  assistantBotProfile: "/workspace/assistant/bot-profile",
  assistantThread: "/workspace/assistant/thread",
} as const;
