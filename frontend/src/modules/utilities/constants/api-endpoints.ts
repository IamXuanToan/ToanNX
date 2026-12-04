const ROOT = "/utilities";
const SHORT_LINKS = `${ROOT}/short-links`;
const QR_CODES = `${ROOT}/qr-codes`;
const PAGES = `${ROOT}/pages`;
const DONATIONS = `${ROOT}/donations`;
const PAGE_FEEDBACKS = `${ROOT}/page-feedbacks`;

/** Endpoint API của module Tiện ích (tương đối với `env.apiBasePath`, khớp `/api/v1/utilities/...` ở BE). */
export const UTILITIES_API_ENDPOINTS = {
  shortLinks: SHORT_LINKS,
  shortLinkStats: `${SHORT_LINKS}/stats`,
  /**
   * Trang trung gian công khai của link rút gọn.
   *
   * @param slug - Slug của link.
   * @returns Path resolve đã mã hóa slug.
   */
  shortLinkResolve: (slug: string) => `${SHORT_LINKS}/resolve/${encodeURIComponent(slug)}`,
  qrCodes: QR_CODES,
  qrCodePreview: `${QR_CODES}/preview`,
  qrCodeBanks: `${QR_CODES}/banks`,
  pagePaths: `${ROOT}/page-paths`,
  pages: PAGES,
  pageFetchMetadata: `${PAGES}/fetch-metadata`,
  /**
   * Sao chép trang.
   *
   * @param id - ID trang gốc.
   * @returns Path action đã mã hóa ID.
   */
  pageDuplicate: (id: string) => `${PAGES}/${encodeURIComponent(id)}/duplicate`,
  donations: DONATIONS,
  donationStats: `${DONATIONS}/stats`,
  donationExport: `${DONATIONS}/export`,
  /**
   * Đổi trạng thái bình luận.
   *
   * @param id - ID giao dịch.
   * @returns Path action đã mã hóa ID.
   */
  donationToggleHidden: (id: string) => `${DONATIONS}/${encodeURIComponent(id)}/toggle-hidden`,
  /**
   * Đọc feed công khai.
   *
   * @param pageId - ID trang ủng hộ.
   * @returns Path feed đã mã hóa ID.
   */
  donationPublicFeed: (pageId: string) => `${PAGES}/${encodeURIComponent(pageId)}/donations/feed`,
  /**
   * Đọc bảng vinh danh công khai.
   *
   * @param pageId - ID trang ủng hộ.
   * @returns Path leaderboard đã mã hóa ID.
   */
  donationPublicLeaderboard: (pageId: string) =>
    `${PAGES}/${encodeURIComponent(pageId)}/donations/leaderboard`,
  /**
   * URL path nhận webhook QR.
   *
   * @param token - Token phương thức.
   * @returns Path backend đã mã hóa token.
   */
  donationWebhook: (token: string) => `${ROOT}/donations/webhook/${encodeURIComponent(token)}`,
  /**
   * Nội dung trang công khai `/<segment>/<slug>`.
   *
   * @param segment - Đường dẫn giữa.
   * @param slug - Slug của trang.
   * @returns Path đã mã hóa từng đoạn.
   */
  pagePublic: (segment: string, slug: string) =>
    `${PAGES}/public/${encodeURIComponent(segment)}/${encodeURIComponent(slug)}`,
  publicFeedbacks: `${ROOT}/public/feedbacks`,
  pageFeedbacks: PAGE_FEEDBACKS,
  /**
   * Gửi cảm ơn phản hồi.
   *
   * @param id - ID phản hồi.
   * @returns Path action đã mã hóa ID.
   */
  pageFeedbackThank: (id: string) => `${PAGE_FEEDBACKS}/${encodeURIComponent(id)}/thank`,
} as const;
