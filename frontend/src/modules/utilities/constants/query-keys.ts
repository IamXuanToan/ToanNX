import { createResourceKeys } from "@/shares/lib/api/resource-keys";

/** Phạm vi chung của query key module Tiện ích (invalidate cả module bằng `["utilities"]`). */
export const UTILITIES_SCOPE = "utilities";

/** Query key của link rút gọn. */
const baseShortLinkKeys = createResourceKeys(UTILITIES_SCOPE, "short-links");
/** Khóa tài nguyên link, thống kê cá nhân và trang trung gian công khai. */
export const shortLinkKeys = {
  ...baseShortLinkKeys,
  /**
   * Khóa thống kê cá nhân.
   *
   * @param ownerId - Tài khoản hiện tại.
   * @returns Khóa tách cache theo tài khoản.
   */
  stats: (ownerId?: string) => [...baseShortLinkKeys.all, "stats", ownerId] as const,
  /**
   * Khóa trang trung gian.
   *
   * @param slug - Slug công khai.
   * @returns Khóa resolve riêng theo slug.
   */
  resolve: (slug: string) => [...baseShortLinkKeys.all, "resolve", slug] as const,
};

const qrCodes = createResourceKeys(UTILITIES_SCOPE, "qr-codes");

/** Query key của mã QR (kèm danh mục ngân hàng và ảnh xem trước). */
export const qrCodeKeys = {
  ...qrCodes,
  /**
   * Chọn khóa danh sách ngân hàng.
   *
   * @returns Khóa danh mục ngân hàng QR.
   */
  banks: () => [...qrCodes.all, "banks"] as const,
  /**
   * Khóa ảnh xem trước.
   *
   * @param input - Dữ liệu dựng QR.
   * @returns Khóa phân biệt từng bản xem trước.
   */
  preview: (input: object) => [...qrCodes.all, "preview", input] as const,
};

/** Query key của đường dẫn giữa. */
export const pagePathKeys = createResourceKeys(UTILITIES_SCOPE, "page-paths");

/** Query key của trang. */
const basePageKeys = createResourceKeys(UTILITIES_SCOPE, "pages");
/** Khóa tài nguyên trang và dữ liệu công khai. */
export const pageKeys = {
  ...basePageKeys,
  /**
   * Khóa trang công khai.
   *
   * @param segment - Đường dẫn giữa.
   * @param slug - Slug giữ nguyên hoa/thường.
   * @returns Khóa theo đường dẫn đầy đủ.
   */
  public: (segment: string, slug: string) =>
    [...basePageKeys.all, "public", segment, slug] as const,
};

/** Query key của quyên góp và ủng hộ (Donations). */
const baseDonationKeys = createResourceKeys(UTILITIES_SCOPE, "donations");
/** Khóa giao dịch ủng hộ, thống kê và các phần dữ liệu công khai. */
export const donationKeys = {
  ...baseDonationKeys,
  /**
   * Khóa số liệu ủng hộ.
   *
   * @param params - Bộ lọc thống kê.
   * @returns Khóa theo phạm vi và khoảng ngày.
   */
  stats: (params?: object) => [...baseDonationKeys.all, "stats", params] as const,
  /**
   * Khóa feed công khai.
   *
   * @param pageId - ID trang ủng hộ.
   * @returns Khóa nguồn feed của trang.
   */
  feed: (pageId: string) => [...baseDonationKeys.all, "feed", pageId] as const,
  /**
   * Khóa bảng vinh danh.
   *
   * @param pageId - ID trang ủng hộ.
   * @returns Khóa leaderboard của trang.
   */
  leaderboard: (pageId: string) => [...baseDonationKeys.all, "leaderboard", pageId] as const,
};

/** Query key của góp ý / báo lỗi ẩn danh (`PageFeedback`). */
export const pageFeedbackKeys = createResourceKeys(UTILITIES_SCOPE, "page-feedbacks");
