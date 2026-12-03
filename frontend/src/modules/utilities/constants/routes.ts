/**
 * @file Đường dẫn nội bộ, bản dịch URL và segment dành riêng của module Tiện ích.
 */
import { NOVEL_PATHNAMES, NOVEL_ROUTES } from "@/modules/novel/constants/routes";

import type { DemoTemplateTypeValue } from "./page-constants";

/** Segment demo dùng chung cho route và danh sách cấm dùng làm segment trang cá nhân. */
const DEMO_SEGMENT = "demo";
/** Gốc URL demo; các route con chỉ khai phần khác biệt. */
const DEMO_ROOT = `/${DEMO_SEGMENT}` as const;
/** Đường dẫn trình soạn thảo mẫu dùng chung với bảng URL theo ngôn ngữ. */
const DEMO_EDITOR_PATH = `${DEMO_ROOT}/editor` as const;
/** Đường dẫn iframe nhận nháp, giữ nguyên giá trị URL hiện tại. */
const PAGE_PREVIEW_PATH = `${DEMO_ROOT}/page-preview` as const;
/** Mẫu route động của thư viện demo, không nội suy trực tiếp tham số người dùng. */
const DEMO_TYPE_PATH = `${DEMO_ROOT}/[type]` as const;

/**
 * Route nội bộ của module Tiện ích (link rút gọn, mã QR, trang, đường dẫn giữa).
 * Route động là hàm trả `{ pathname, params }` cho `Link`/`router` của `@/i18n/navigation`.
 */
export const UTILITIES_ROUTES = {
  dashboard: "/admin/utilities",
  donations: "/admin/donations",
  shortLinks: "/admin/short-links",
  shortLinkCreate: "/admin/short-links/new",
  /**
   * Tạo route chi tiết link rút gọn để bộ định tuyến xử lý tham số động.
   *
   * @param id - UUID của link cần mở.
   * @returns Pathname nội bộ và tham số id, chưa gắn locale.
   */
  shortLinkDetail: (id: string) => ({
    pathname: "/admin/short-links/[id]" as const,
    params: { id },
  }),
  /** Trang thông báo khi `/s/{slug}` không chuyển hướng được (`?reason=not-found|expired|busy`). */
  linkUnavailable: "/link-unavailable",
  qrCodes: "/admin/qr-codes",
  qrCodeCreate: "/admin/qr-codes/new",
  /**
   * Tạo route chi tiết mã QR.
   *
   * @param id - UUID của mã QR cần mở.
   * @returns Pathname nội bộ và tham số id, chưa gắn locale.
   */
  qrCodeDetail: (id: string) => ({ pathname: "/admin/qr-codes/[id]" as const, params: { id } }),
  pages: "/admin/pages",
  pageCreate: "/admin/pages/new",
  /**
   * Tạo route chi tiết trang tùy chỉnh.
   *
   * @param id - UUID của trang cần mở.
   * @returns Pathname nội bộ và tham số id, chưa gắn locale.
   */
  pageDetail: (id: string) => ({ pathname: "/admin/pages/[id]" as const, params: { id } }),
  pagePaths: "/admin/page-paths",
  pagePathCreate: "/admin/page-paths/new",
  /**
   * Tạo route chi tiết đường dẫn giữa.
   *
   * @param id - UUID của đường dẫn giữa cần mở.
   * @returns Pathname nội bộ và tham số id, chưa gắn locale.
   */
  pagePathDetail: (id: string) => ({
    pathname: "/admin/page-paths/[id]" as const,
    params: { id },
  }),
  pageFeedbacks: "/admin/feedbacks",
  /**
   * Tạo route chi tiết phản hồi trang.
   *
   * @param id - UUID của phản hồi cần mở.
   * @returns Pathname nội bộ và tham số id, chưa gắn locale.
   */
  pageFeedbackDetail: (id: string) => ({
    pathname: "/admin/feedbacks/[id]" as const,
    params: { id },
  }),
  /** Trang xem trước trực tiếp các mẫu template công khai. */
  demo: DEMO_ROOT,
  /** Trang demo trình soạn thảo Notion-like mới. */
  demoEditor: DEMO_EDITOR_PATH,
  /** Khung trình duyệt nội bộ nhận dữ liệu nháp từ form biên tập. */
  pagePreview: PAGE_PREVIEW_PATH,
  /**
   * Tạo route xem mẫu theo loại template.
   *
   * @param type - Loại template thuộc danh mục demo được hỗ trợ.
   * @returns Pathname động và tham số type, dùng chung gốc demo.
   */
  demoType: (type: DemoTemplateTypeValue) => ({
    pathname: DEMO_TYPE_PATH,
    params: { type },
  }),
} as const;

/**
 * Route nội bộ hiển thị trang công khai. Người xem mở `toannx.com/<segment>/<slug>`; `proxy.ts` rewrite sang đây
 * (Next không cho `[locale]` và `[segment]` cùng cấp nên không đặt trang ở gốc).
 */
export const PUBLIC_PAGE_ROUTE_PREFIX = "page-view";

/** Pathname theo ngôn ngữ của module Tiện ích (gộp vào `routing.pathnames`). */
export const UTILITIES_PATHNAMES = {
  "/admin/utilities": {
    vi: "/quan-tri/tien-ich",
    en: "/admin/utilities",
  },
  "/admin/donations": {
    vi: "/quan-tri/tien-ich/quyen-gop",
    en: "/admin/utilities/donations",
  },
  "/admin/short-links": {
    vi: "/quan-tri/tien-ich/link-rut-gon",
    en: "/admin/utilities/short-links",
  },
  "/admin/short-links/new": {
    vi: "/quan-tri/tien-ich/link-rut-gon/tao-moi",
    en: "/admin/utilities/short-links/new",
  },
  "/admin/short-links/[id]": {
    vi: "/quan-tri/tien-ich/link-rut-gon/[id]",
    en: "/admin/utilities/short-links/[id]",
  },
  "/link-unavailable": { vi: "/lien-ket-khong-kha-dung", en: "/link-unavailable" },
  "/admin/qr-codes": { vi: "/quan-tri/tien-ich/ma-qr", en: "/admin/utilities/qr-codes" },
  "/admin/qr-codes/new": {
    vi: "/quan-tri/tien-ich/ma-qr/tao-moi",
    en: "/admin/utilities/qr-codes/new",
  },
  "/admin/qr-codes/[id]": {
    vi: "/quan-tri/tien-ich/ma-qr/[id]",
    en: "/admin/utilities/qr-codes/[id]",
  },
  "/admin/pages": { vi: "/quan-tri/tien-ich/trang", en: "/admin/utilities/pages" },
  "/admin/pages/new": { vi: "/quan-tri/tien-ich/trang/tao-moi", en: "/admin/utilities/pages/new" },
  "/admin/pages/[id]": { vi: "/quan-tri/tien-ich/trang/[id]", en: "/admin/utilities/pages/[id]" },
  "/admin/page-paths": { vi: "/quan-tri/tien-ich/duong-dan", en: "/admin/utilities/page-paths" },
  "/admin/page-paths/new": {
    vi: "/quan-tri/tien-ich/duong-dan/tao-moi",
    en: "/admin/utilities/page-paths/new",
  },
  "/admin/page-paths/[id]": {
    vi: "/quan-tri/tien-ich/duong-dan/[id]",
    en: "/admin/utilities/page-paths/[id]",
  },
  "/admin/feedbacks": {
    vi: "/quan-tri/tien-ich/gop-y",
    en: "/admin/utilities/feedbacks",
  },
  "/admin/feedbacks/[id]": {
    vi: "/quan-tri/tien-ich/gop-y/[id]",
    en: "/admin/utilities/feedbacks/[id]",
  },
  [DEMO_ROOT]: { vi: DEMO_ROOT, en: DEMO_ROOT },
  [DEMO_EDITOR_PATH]: { vi: DEMO_EDITOR_PATH, en: DEMO_EDITOR_PATH },
  [PAGE_PREVIEW_PATH]: { vi: PAGE_PREVIEW_PATH, en: PAGE_PREVIEW_PATH },
  [DEMO_TYPE_PATH]: { vi: DEMO_TYPE_PATH, en: DEMO_TYPE_PATH },
} as const;

/**
 * Đoạn đầu URL không phải trang công khai (khớp BE `PUBLIC_RESERVED_SEGMENTS`). `proxy.ts` chỉ rewrite URL đúng
 * hai đoạn mà đoạn đầu không nằm ở đây.
 */
export const RESERVED_SEGMENTS = new Set([
  "vi",
  "en",
  "api",
  "s",
  "_next",
  "admin",
  "quan-tri",
  "login",
  "dang-nhap",
  "robots",
  "sitemap",
  "icon",
  "media",
  "static",
  NOVEL_ROUTES.catalog.slice(1),
  NOVEL_PATHNAMES[NOVEL_ROUTES.catalog].vi.slice(1),
  "favicon",
  "lien-ket-khong-kha-dung",
  "link-unavailable",
  DEMO_SEGMENT,
  "portal",
  "ca-nhan",
  "tien-ich",
  "utilities",
  PUBLIC_PAGE_ROUTE_PREFIX,
]);
