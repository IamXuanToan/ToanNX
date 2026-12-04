const PORTAL_BASE = "/portal";
const PORTAL_VI_BASE = "/ca-nhan";
const CREATE_SUFFIX = "/new";
const CREATE_VI_SUFFIX = "/tao-moi";
const DETAIL_SUFFIX = "/[id]";

/** Gốc tài nguyên khai một lần cho danh sách, tạo mới, chi tiết và bản dịch. */
const RESOURCE_BASES = {
  assets: { internal: `${PORTAL_BASE}/assets`, vi: `${PORTAL_VI_BASE}/thiet-bi` },
  warrantyClaims: { internal: `${PORTAL_BASE}/warranty-claims`, vi: `${PORTAL_VI_BASE}/bao-hanh` },
  subscriptions: { internal: `${PORTAL_BASE}/subscriptions`, vi: `${PORTAL_VI_BASE}/dich-vu` },
  subscriptionPayments: {
    internal: `${PORTAL_BASE}/subscription-payments`,
    vi: `${PORTAL_VI_BASE}/gia-han`,
  },
  vault: { internal: `${PORTAL_BASE}/vault`, vi: `${PORTAL_VI_BASE}/ket-sat` },
  reminders: { internal: `${PORTAL_BASE}/reminders`, vi: `${PORTAL_VI_BASE}/nhac-viec` },
} as const;

/** Template chi tiết giữ literal type cho cả khóa pathname và href động. */
const DETAIL_PATHS = {
  asset: `${RESOURCE_BASES.assets.internal}${DETAIL_SUFFIX}`,
  warrantyClaim: `${RESOURCE_BASES.warrantyClaims.internal}${DETAIL_SUFFIX}`,
  subscription: `${RESOURCE_BASES.subscriptions.internal}${DETAIL_SUFFIX}`,
  vault: `${RESOURCE_BASES.vault.internal}${DETAIL_SUFFIX}`,
  reminder: `${RESOURCE_BASES.reminders.internal}${DETAIL_SUFFIX}`,
} as const;

const ADMIN_ASSISTANT = {
  internal: "/admin/workspace/assistant",
  vi: "/quan-tri/he-thong/tro-ly-ai",
  en: "/admin/system/assistant",
} as const;

/** Route nội bộ của module Workspace trong Portal (`/ca-nhan/...`) & Admin (`/quan-tri/...`). */
export const WORKSPACE_ROUTES = {
  assets: RESOURCE_BASES.assets.internal,
  assetCreate: `${RESOURCE_BASES.assets.internal}${CREATE_SUFFIX}`,
  /**
   * Dựng href chi tiết thiết bị, không tự điều hướng.
   *
   * @param id - UUID bản ghi.
   * @returns Template pathname và tham số id cho Link/router.
   */
  assetDetail: (id: string) => ({
    pathname: DETAIL_PATHS.asset,
    params: { id },
  }),
  warrantyClaims: RESOURCE_BASES.warrantyClaims.internal,
  warrantyClaimCreate: `${RESOURCE_BASES.warrantyClaims.internal}${CREATE_SUFFIX}`,
  /**
   * Dựng href chi tiết phiếu bảo hành/sửa chữa, không tự điều hướng.
   *
   * @param id - UUID bản ghi.
   * @returns Template pathname và tham số id cho Link/router.
   */
  warrantyClaimDetail: (id: string) => ({
    pathname: DETAIL_PATHS.warrantyClaim,
    params: { id },
  }),
  subscriptions: RESOURCE_BASES.subscriptions.internal,
  subscriptionCreate: `${RESOURCE_BASES.subscriptions.internal}${CREATE_SUFFIX}`,
  /**
   * Dựng href chi tiết dịch vụ định kỳ, không tự điều hướng.
   *
   * @param id - UUID bản ghi.
   * @returns Template pathname và tham số id cho Link/router.
   */
  subscriptionDetail: (id: string) => ({
    pathname: DETAIL_PATHS.subscription,
    params: { id },
  }),
  subscriptionPayments: RESOURCE_BASES.subscriptionPayments.internal,
  vault: RESOURCE_BASES.vault.internal,
  vaultCreate: `${RESOURCE_BASES.vault.internal}${CREATE_SUFFIX}`,
  /**
   * Dựng href chi tiết mục két sắt, không tự điều hướng.
   *
   * @param id - UUID bản ghi.
   * @returns Template pathname và tham số id cho Link/router.
   */
  vaultDetail: (id: string) => ({
    pathname: DETAIL_PATHS.vault,
    params: { id },
  }),
  reminders: RESOURCE_BASES.reminders.internal,
  reminderCreate: `${RESOURCE_BASES.reminders.internal}${CREATE_SUFFIX}`,
  /**
   * Dựng href chi tiết nhắc việc, không tự điều hướng.
   *
   * @param id - UUID bản ghi.
   * @returns Template pathname và tham số id cho Link/router.
   */
  reminderDetail: (id: string) => ({
    pathname: DETAIL_PATHS.reminder,
    params: { id },
  }),
  adminAssistant: ADMIN_ASSISTANT.internal,
  adminAssistantModels: `${ADMIN_ASSISTANT.internal}/models`,
} as const;

/** Pathname theo ngôn ngữ của module Workspace (gộp vào `routing.pathnames`). */
export const WORKSPACE_PATHNAMES = {
  [RESOURCE_BASES.assets.internal]: {
    vi: RESOURCE_BASES.assets.vi,
    en: RESOURCE_BASES.assets.internal,
  },
  [WORKSPACE_ROUTES.assetCreate]: {
    vi: `${RESOURCE_BASES.assets.vi}${CREATE_VI_SUFFIX}`,
    en: WORKSPACE_ROUTES.assetCreate,
  },
  [DETAIL_PATHS.asset]: {
    vi: `${RESOURCE_BASES.assets.vi}${DETAIL_SUFFIX}`,
    en: DETAIL_PATHS.asset,
  },
  [RESOURCE_BASES.warrantyClaims.internal]: {
    vi: RESOURCE_BASES.warrantyClaims.vi,
    en: RESOURCE_BASES.warrantyClaims.internal,
  },
  [WORKSPACE_ROUTES.warrantyClaimCreate]: {
    vi: `${RESOURCE_BASES.warrantyClaims.vi}${CREATE_VI_SUFFIX}`,
    en: WORKSPACE_ROUTES.warrantyClaimCreate,
  },
  [DETAIL_PATHS.warrantyClaim]: {
    vi: `${RESOURCE_BASES.warrantyClaims.vi}${DETAIL_SUFFIX}`,
    en: DETAIL_PATHS.warrantyClaim,
  },
  [RESOURCE_BASES.subscriptions.internal]: {
    vi: RESOURCE_BASES.subscriptions.vi,
    en: RESOURCE_BASES.subscriptions.internal,
  },
  [WORKSPACE_ROUTES.subscriptionCreate]: {
    vi: `${RESOURCE_BASES.subscriptions.vi}${CREATE_VI_SUFFIX}`,
    en: WORKSPACE_ROUTES.subscriptionCreate,
  },
  [DETAIL_PATHS.subscription]: {
    vi: `${RESOURCE_BASES.subscriptions.vi}${DETAIL_SUFFIX}`,
    en: DETAIL_PATHS.subscription,
  },
  [RESOURCE_BASES.subscriptionPayments.internal]: {
    vi: RESOURCE_BASES.subscriptionPayments.vi,
    en: RESOURCE_BASES.subscriptionPayments.internal,
  },
  [RESOURCE_BASES.vault.internal]: {
    vi: RESOURCE_BASES.vault.vi,
    en: RESOURCE_BASES.vault.internal,
  },
  [WORKSPACE_ROUTES.vaultCreate]: {
    vi: `${RESOURCE_BASES.vault.vi}${CREATE_VI_SUFFIX}`,
    en: WORKSPACE_ROUTES.vaultCreate,
  },
  [DETAIL_PATHS.vault]: {
    vi: `${RESOURCE_BASES.vault.vi}${DETAIL_SUFFIX}`,
    en: DETAIL_PATHS.vault,
  },
  [RESOURCE_BASES.reminders.internal]: {
    vi: RESOURCE_BASES.reminders.vi,
    en: RESOURCE_BASES.reminders.internal,
  },
  [WORKSPACE_ROUTES.reminderCreate]: {
    vi: `${RESOURCE_BASES.reminders.vi}${CREATE_VI_SUFFIX}`,
    en: WORKSPACE_ROUTES.reminderCreate,
  },
  [DETAIL_PATHS.reminder]: {
    vi: `${RESOURCE_BASES.reminders.vi}${DETAIL_SUFFIX}`,
    en: DETAIL_PATHS.reminder,
  },
  [ADMIN_ASSISTANT.internal]: {
    vi: ADMIN_ASSISTANT.vi,
    en: ADMIN_ASSISTANT.en,
  },
  [WORKSPACE_ROUTES.adminAssistantModels]: {
    vi: `${ADMIN_ASSISTANT.vi}/mo-hinh`,
    en: `${ADMIN_ASSISTANT.en}/models`,
  },
} as const;
