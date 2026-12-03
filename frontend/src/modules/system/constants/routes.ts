const ADMIN_BASE = "/admin";
const ADMIN_VI_BASE = "/quan-tri/he-thong";
const ADMIN_EN_BASE = `${ADMIN_BASE}/system` as const;
const CREATE_SUFFIX = "/new";
const CREATE_VI_SUFFIX = "/tao-moi";
const DETAIL_SUFFIX = "/[id]";

/** Gốc nội bộ và bản dịch dùng chung cho danh sách, tạo mới và chi tiết. */
const RESOURCE_BASES = {
  users: {
    internal: `${ADMIN_BASE}/users`,
    vi: `${ADMIN_VI_BASE}/nguoi-dung`,
    en: `${ADMIN_EN_BASE}/users`,
  },
  sessions: {
    internal: `${ADMIN_BASE}/sessions`,
    vi: `${ADMIN_VI_BASE}/phien`,
    en: `${ADMIN_EN_BASE}/sessions`,
  },
  roles: {
    internal: `${ADMIN_BASE}/roles`,
    vi: `${ADMIN_VI_BASE}/vai-tro`,
    en: `${ADMIN_EN_BASE}/roles`,
  },
  announcements: {
    internal: `${ADMIN_BASE}/announcements`,
    vi: `${ADMIN_VI_BASE}/gui-thong-bao`,
    en: `${ADMIN_EN_BASE}/announcements`,
  },
  currencies: {
    internal: `${ADMIN_BASE}/currencies`,
    vi: `${ADMIN_VI_BASE}/tien-te`,
    en: `${ADMIN_EN_BASE}/currencies`,
  },
  "exchange-rates": {
    internal: `${ADMIN_BASE}/exchange-rates`,
    vi: `${ADMIN_VI_BASE}/ty-gia`,
    en: `${ADMIN_EN_BASE}/exchange-rates`,
  },
  journal: {
    internal: `${ADMIN_BASE}/journal`,
    vi: `${ADMIN_VI_BASE}/nhat-ky`,
    en: `${ADMIN_EN_BASE}/journal`,
  },
  "email-templates": {
    internal: `${ADMIN_BASE}/email-templates`,
    vi: `${ADMIN_VI_BASE}/mau-email`,
    en: `${ADMIN_EN_BASE}/email-templates`,
  },
  languages: {
    internal: `${ADMIN_BASE}/languages`,
    vi: `${ADMIN_VI_BASE}/ngon-ngu`,
    en: `${ADMIN_EN_BASE}/languages`,
  },
} as const;

/** Template động giữ nguyên literal type khi dùng làm khóa pathname và Link. */
const DYNAMIC_PATHS = {
  authCallback: "/auth/callback/[provider]",
  fileAccess: "/files/[id]",
  user: `${RESOURCE_BASES["users"].internal}${DETAIL_SUFFIX}`,
  role: `${RESOURCE_BASES["roles"].internal}${DETAIL_SUFFIX}`,
  currency: `${RESOURCE_BASES["currencies"].internal}${DETAIL_SUFFIX}`,
  journalEntry: `${RESOURCE_BASES["journal"].internal}${DETAIL_SUFFIX}`,
  emailTemplate: `${RESOURCE_BASES["email-templates"].internal}${DETAIL_SUFFIX}`,
  language: `${RESOURCE_BASES["languages"].internal}${DETAIL_SUFFIX}`,
} as const;

/**
 * Route nội bộ của module System: đăng nhập/đặt lại mật khẩu, người dùng, phiên, vai trò, quyền, thư viện và
 * nhật ký. Route động là hàm trả `{ pathname, params }` cho `Link`/`router` của `@/i18n/navigation`.
 */
export const SYSTEM_ROUTES = {
  login: "/login",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  verifyEmail: "/verify-email",
  invitation: "/invitation",
  /**
   * Dựng route callback và tham số nhà cung cấp.
   *
   * @param provider - Tên nhà cung cấp OAuth.
   * @returns { pathname, params } cho navigation; không điều hướng ngay.
   */
  authCallback: (provider: string) => ({
    pathname: DYNAMIC_PATHS.authCallback,
    params: { provider },
  }),
  users: RESOURCE_BASES["users"].internal,
  userCreate: `${RESOURCE_BASES["users"].internal}${CREATE_SUFFIX}` as const,
  /**
   * Dựng route chi tiết người dùng.
   *
   * @param id - ID người dùng.
   * @returns { pathname, params } cho navigation; không điều hướng ngay.
   */
  userDetail: (id: string) => ({ pathname: DYNAMIC_PATHS.user, params: { id } }),
  sessions: RESOURCE_BASES.sessions.internal,
  roles: RESOURCE_BASES["roles"].internal,
  roleCreate: `${RESOURCE_BASES["roles"].internal}${CREATE_SUFFIX}` as const,
  /**
   * Dựng route chi tiết vai trò.
   *
   * @param id - ID vai trò.
   * @returns { pathname, params } cho navigation; không điều hướng ngay.
   */
  roleDetail: (id: string) => ({ pathname: DYNAMIC_PATHS.role, params: { id } }),
  permissions: `${ADMIN_BASE}/permissions` as const,
  library: `${ADMIN_BASE}/attachments` as const,
  /**
   * Dựng route chia sẻ tệp, không chứa URL storage.
   *
   * @param id - ID tệp cần kiểm quyền.
   * @returns { pathname, params } cho navigation; không điều hướng ngay.
   */
  fileAccess: (id: string) => ({ pathname: DYNAMIC_PATHS.fileAccess, params: { id } }),
  settings: `${ADMIN_BASE}/settings` as const,
  notifications: `${ADMIN_BASE}/notifications` as const,
  announcements: RESOURCE_BASES["announcements"].internal,
  announcementCreate: `${RESOURCE_BASES["announcements"].internal}${CREATE_SUFFIX}` as const,
  currencies: RESOURCE_BASES["currencies"].internal,
  currencyCreate: `${RESOURCE_BASES["currencies"].internal}${CREATE_SUFFIX}` as const,
  /**
   * Dựng route chi tiết tiền tệ.
   *
   * @param id - ID tiền tệ.
   * @returns { pathname, params } cho navigation; không điều hướng ngay.
   */
  currencyDetail: (id: string) => ({ pathname: DYNAMIC_PATHS.currency, params: { id } }),
  exchangeRates: RESOURCE_BASES["exchange-rates"].internal,
  exchangeRateCreate: `${RESOURCE_BASES["exchange-rates"].internal}${CREATE_SUFFIX}` as const,
  webhooks: `${ADMIN_BASE}/webhooks` as const,
  callbacks: `${ADMIN_BASE}/callbacks` as const,
  journalEntries: RESOURCE_BASES["journal"].internal,
  /**
   * Dựng route chi tiết lịch sử thay đổi.
   *
   * @param id - ID bản ghi lịch sử.
   * @returns { pathname, params } cho navigation; không điều hướng ngay.
   */
  journalEntryDetail: (id: string) => ({
    pathname: DYNAMIC_PATHS.journalEntry,
    params: { id },
  }),
  emailTemplates: RESOURCE_BASES["email-templates"].internal,
  emailTemplateCreate: `${RESOURCE_BASES["email-templates"].internal}${CREATE_SUFFIX}` as const,
  /**
   * Dựng route chi tiết mẫu email.
   *
   * @param id - ID mẫu email.
   * @returns { pathname, params } cho navigation; không điều hướng ngay.
   */
  emailTemplateDetail: (id: string) => ({
    pathname: DYNAMIC_PATHS.emailTemplate,
    params: { id },
  }),
  languages: RESOURCE_BASES["languages"].internal,
  languageCreate: `${RESOURCE_BASES["languages"].internal}${CREATE_SUFFIX}` as const,
  /**
   * Dựng route chi tiết ngôn ngữ.
   *
   * @param id - ID ngôn ngữ.
   * @returns { pathname, params } cho navigation; không điều hướng ngay.
   */
  languageDetail: (id: string) => ({
    pathname: DYNAMIC_PATHS.language,
    params: { id },
  }),
} as const;

/** Pathname theo ngôn ngữ của module System (gộp vào `routing.pathnames`). */
export const SYSTEM_PATHNAMES = {
  [SYSTEM_ROUTES.login]: { vi: "/dang-nhap", en: SYSTEM_ROUTES.login },
  [SYSTEM_ROUTES.forgotPassword]: { vi: "/quen-mat-khau", en: SYSTEM_ROUTES.forgotPassword },
  [SYSTEM_ROUTES.resetPassword]: { vi: "/dat-lai-mat-khau", en: SYSTEM_ROUTES.resetPassword },
  [SYSTEM_ROUTES.verifyEmail]: { vi: "/xac-minh-email", en: SYSTEM_ROUTES.verifyEmail },
  [SYSTEM_ROUTES.invitation]: { vi: "/loi-moi", en: SYSTEM_ROUTES.invitation },
  [DYNAMIC_PATHS.authCallback]: {
    vi: DYNAMIC_PATHS.authCallback,
    en: DYNAMIC_PATHS.authCallback,
  },
  [SYSTEM_ROUTES.users]: { vi: RESOURCE_BASES["users"].vi, en: RESOURCE_BASES["users"].en },
  [SYSTEM_ROUTES.userCreate]: {
    vi: `${RESOURCE_BASES["users"].vi}${CREATE_VI_SUFFIX}`,
    en: `${RESOURCE_BASES["users"].en}${CREATE_SUFFIX}`,
  },
  [DYNAMIC_PATHS.user]: {
    vi: `${RESOURCE_BASES["users"].vi}${DETAIL_SUFFIX}`,
    en: `${RESOURCE_BASES["users"].en}${DETAIL_SUFFIX}`,
  },
  [RESOURCE_BASES.sessions.internal]: {
    vi: RESOURCE_BASES.sessions.vi,
    en: RESOURCE_BASES.sessions.en,
  },
  [SYSTEM_ROUTES.roles]: { vi: RESOURCE_BASES["roles"].vi, en: RESOURCE_BASES["roles"].en },
  [SYSTEM_ROUTES.roleCreate]: {
    vi: `${RESOURCE_BASES["roles"].vi}${CREATE_VI_SUFFIX}`,
    en: `${RESOURCE_BASES["roles"].en}${CREATE_SUFFIX}`,
  },
  [DYNAMIC_PATHS.role]: {
    vi: `${RESOURCE_BASES["roles"].vi}${DETAIL_SUFFIX}`,
    en: `${RESOURCE_BASES["roles"].en}${DETAIL_SUFFIX}`,
  },
  [SYSTEM_ROUTES.permissions]: { vi: `${ADMIN_VI_BASE}/quyen`, en: `${ADMIN_EN_BASE}/permissions` },
  [SYSTEM_ROUTES.library]: { vi: `${ADMIN_VI_BASE}/thu-vien`, en: `${ADMIN_EN_BASE}/attachments` },
  [DYNAMIC_PATHS.fileAccess]: { vi: "/tep/[id]", en: DYNAMIC_PATHS.fileAccess },
  [SYSTEM_ROUTES.settings]: { vi: `${ADMIN_VI_BASE}/cai-dat`, en: `${ADMIN_EN_BASE}/settings` },
  [SYSTEM_ROUTES.notifications]: {
    vi: `${ADMIN_VI_BASE}/nhat-ky-thong-bao`,
    en: `${ADMIN_EN_BASE}/notification-log`,
  },
  [SYSTEM_ROUTES.announcements]: {
    vi: RESOURCE_BASES["announcements"].vi,
    en: RESOURCE_BASES["announcements"].en,
  },
  [SYSTEM_ROUTES.announcementCreate]: {
    vi: `${RESOURCE_BASES["announcements"].vi}${CREATE_VI_SUFFIX}`,
    en: `${RESOURCE_BASES["announcements"].en}${CREATE_SUFFIX}`,
  },
  [SYSTEM_ROUTES.currencies]: {
    vi: RESOURCE_BASES["currencies"].vi,
    en: RESOURCE_BASES["currencies"].en,
  },
  [SYSTEM_ROUTES.currencyCreate]: {
    vi: `${RESOURCE_BASES["currencies"].vi}${CREATE_VI_SUFFIX}`,
    en: `${RESOURCE_BASES["currencies"].en}${CREATE_SUFFIX}`,
  },
  [DYNAMIC_PATHS.currency]: {
    vi: `${RESOURCE_BASES["currencies"].vi}${DETAIL_SUFFIX}`,
    en: `${RESOURCE_BASES["currencies"].en}${DETAIL_SUFFIX}`,
  },
  [SYSTEM_ROUTES.exchangeRates]: {
    vi: RESOURCE_BASES["exchange-rates"].vi,
    en: RESOURCE_BASES["exchange-rates"].en,
  },
  [SYSTEM_ROUTES.exchangeRateCreate]: {
    vi: `${RESOURCE_BASES["exchange-rates"].vi}${CREATE_VI_SUFFIX}`,
    en: `${RESOURCE_BASES["exchange-rates"].en}${CREATE_SUFFIX}`,
  },
  [SYSTEM_ROUTES.webhooks]: { vi: `${ADMIN_VI_BASE}/webhook`, en: `${ADMIN_EN_BASE}/webhooks` },
  [SYSTEM_ROUTES.callbacks]: { vi: `${ADMIN_VI_BASE}/callback`, en: `${ADMIN_EN_BASE}/callbacks` },
  [SYSTEM_ROUTES.emailTemplates]: {
    vi: RESOURCE_BASES["email-templates"].vi,
    en: RESOURCE_BASES["email-templates"].en,
  },
  [SYSTEM_ROUTES.emailTemplateCreate]: {
    vi: `${RESOURCE_BASES["email-templates"].vi}${CREATE_VI_SUFFIX}`,
    en: `${RESOURCE_BASES["email-templates"].en}${CREATE_SUFFIX}`,
  },
  [DYNAMIC_PATHS.emailTemplate]: {
    vi: `${RESOURCE_BASES["email-templates"].vi}${DETAIL_SUFFIX}`,
    en: `${RESOURCE_BASES["email-templates"].en}${DETAIL_SUFFIX}`,
  },
  [SYSTEM_ROUTES.languages]: {
    vi: RESOURCE_BASES["languages"].vi,
    en: RESOURCE_BASES["languages"].en,
  },
  [SYSTEM_ROUTES.languageCreate]: {
    vi: `${RESOURCE_BASES["languages"].vi}${CREATE_VI_SUFFIX}`,
    en: `${RESOURCE_BASES["languages"].en}${CREATE_SUFFIX}`,
  },
  [DYNAMIC_PATHS.language]: {
    vi: `${RESOURCE_BASES["languages"].vi}${DETAIL_SUFFIX}`,
    en: `${RESOURCE_BASES["languages"].en}${DETAIL_SUFFIX}`,
  },
  [SYSTEM_ROUTES.journalEntries]: {
    vi: RESOURCE_BASES["journal"].vi,
    en: RESOURCE_BASES["journal"].en,
  },
  [DYNAMIC_PATHS.journalEntry]: {
    vi: `${RESOURCE_BASES["journal"].vi}${DETAIL_SUFFIX}`,
    en: `${RESOURCE_BASES["journal"].en}${DETAIL_SUFFIX}`,
  },
} as const;
