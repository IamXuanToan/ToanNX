import { createResourceKeys } from "@/shares/lib/api/resource-keys";

/** Phạm vi chung của query key module Workspace (invalidate toàn bộ bằng `workspaceKeys.all`). */
export const WORKSPACE_SCOPE = "workspace";

/** Query key của module Workspace. */
export const workspaceKeys = {
  subscriptionProviders: createResourceKeys(WORKSPACE_SCOPE, "subscription-providers"),
  workspaceOptions: createResourceKeys(WORKSPACE_SCOPE, "workspace-options"),
  all: [WORKSPACE_SCOPE] as const,
  assistantModels: createResourceKeys(WORKSPACE_SCOPE, "assistant-models"),
  assets: createResourceKeys(WORKSPACE_SCOPE, "assets"),
  warrantyClaims: createResourceKeys(WORKSPACE_SCOPE, "warranty-claims"),
  subscriptions: createResourceKeys(WORKSPACE_SCOPE, "subscriptions"),
  subscriptionPayments: createResourceKeys(WORKSPACE_SCOPE, "subscription-payments"),
  vaultItems: createResourceKeys(WORKSPACE_SCOPE, "vault-items"),
  reminders: createResourceKeys(WORKSPACE_SCOPE, "reminders"),
  reminderTopics: createResourceKeys(WORKSPACE_SCOPE, "reminder-topics"),
  /**
   * Dựng khóa React Query `assistantConfig` để phân biệt phạm vi và tham số truy vấn.
   *
   * @returns Tuple khóa truy vấn giữ literal type, gồm scope tài nguyên và các tham số dùng để phân biệt
   * cache.
   */
  assistantConfig: () => [WORKSPACE_SCOPE, "assistant-config"] as const,
  /**
   * Dựng khóa React Query `assistantBotProfile` để phân biệt phạm vi và tham số truy vấn.
   *
   * @returns Tuple khóa truy vấn giữ literal type, gồm scope tài nguyên và các tham số dùng để phân biệt
   * cache.
   */
  assistantBotProfile: () => [WORKSPACE_SCOPE, "assistant-bot-profile"] as const,
  /**
   * Dựng khóa React Query `assistantThreadRoot` để phân biệt phạm vi và tham số truy vấn.
   *
   * @returns Tuple khóa truy vấn giữ literal type, gồm scope tài nguyên và các tham số dùng để phân biệt
   * cache.
   */
  assistantThreadRoot: () => [WORKSPACE_SCOPE, "assistant-thread"] as const,
  /**
   * Dựng khóa React Query `assistantThread` để phân biệt phạm vi và tham số truy vấn.
   *
   * @param page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
   * @returns Tuple khóa truy vấn giữ literal type, gồm scope tài nguyên và các tham số dùng để phân biệt
   * cache.
   */
  assistantThread: (page: number) => [WORKSPACE_SCOPE, "assistant-thread", page] as const,
  /**
   * Dựng khóa React Query `setting` để phân biệt phạm vi và tham số truy vấn.
   *
   * @param ownerId - Khóa chính chủ sở hữu được dùng làm bộ lọc hoặc dữ liệu thao tác.
   * @returns Tuple khóa truy vấn giữ literal type, gồm scope tài nguyên và các tham số dùng để phân biệt
   * cache.
   */
  setting: (ownerId?: string | null) => [WORKSPACE_SCOPE, "setting", ownerId ?? "me"] as const,
  /**
   * Dựng khóa React Query `dashboardSummaryRoot` để phân biệt phạm vi và tham số truy vấn.
   *
   * @returns Tuple khóa truy vấn giữ literal type, gồm scope tài nguyên và các tham số dùng để phân biệt
   * cache.
   */
  dashboardSummaryRoot: () => [WORKSPACE_SCOPE, "dashboard-summary"] as const,
  /**
   * Dựng khóa React Query `dashboardSummary` để phân biệt phạm vi và tham số truy vấn.
   *
   * @param ownerId - Khóa chính chủ sở hữu được dùng làm bộ lọc hoặc dữ liệu thao tác.
   * @returns Tuple khóa truy vấn giữ literal type, gồm scope tài nguyên và các tham số dùng để phân biệt
   * cache.
   */
  dashboardSummary: (ownerId?: string | null) =>
    [WORKSPACE_SCOPE, "dashboard-summary", ownerId ?? "me"] as const,
  /**
   * Dựng khóa React Query `calendarRoot` để phân biệt phạm vi và tham số truy vấn.
   *
   * @returns Tuple khóa truy vấn giữ literal type, gồm scope tài nguyên và các tham số dùng để phân biệt
   * cache.
   */
  calendarRoot: () => [WORKSPACE_SCOPE, "calendar"] as const,
  /**
   * Dựng khóa React Query `calendarConvertDate` để phân biệt phạm vi và tham số truy vấn.
   *
   * @param params - Tham số route Next.js, được phân giải trước khi dựng View.
   * @returns Tuple khóa truy vấn giữ literal type, gồm scope tài nguyên và các tham số dùng để phân biệt
   * cache.
   */
  calendarConvertDate: (params: object) =>
    [WORKSPACE_SCOPE, "calendar-convert-date", params] as const,
  /**
   * Dựng khóa React Query `calendar` để phân biệt phạm vi và tham số truy vấn.
   *
   * @param params - Tham số route Next.js, được phân giải trước khi dựng View.
   * @returns Tuple khóa truy vấn giữ literal type, gồm scope tài nguyên và các tham số dùng để phân biệt
   * cache.
   */
  calendar: (params: object) => [WORKSPACE_SCOPE, "calendar", params] as const,
};
