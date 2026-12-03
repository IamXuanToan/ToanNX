/** Kiểu dữ liệu cho nghiệp vụ quyên góp / ủng hộ (Donation). */
export type DonationTier = "NORMAL" | "BRONZE" | "SILVER" | "GOLD" | "DIAMOND";

/**
 * Các giá trị hợp lệ của giao dịch quyên góp: `NOODLE`, `COFFEE`, `BREAKFAST`, `BOOK`, `HOTPOT`, `SPECIAL`, `CUSTOM`.
 */
export type DonationGiftType =
  "NOODLE" | "COFFEE" | "BREAKFAST" | "BOOK" | "HOTPOT" | "SPECIAL" | "CUSTOM";

/**
 * Dữ liệu gồm `id`, `pageId`, `pageTitle`, `qrItemId`, `sepayId`, `amount`, `donorTitle`, `message`, `originalContent`, `giftType`, `giftLabel`, `tier`, `tierExpiresAt`, `isHidden`, `isCensored`, `receivedAt`, `createdAt`, `updatedAt`, dùng trong phần xử lý tương ứng của module.
 */
export type DonationTransaction = {
  id: string;
  pageId: string;
  pageTitle: string;
  qrItemId: string;
  sepayId: string;
  amount: number;
  donorTitle: string;
  message: string;
  originalContent: string;
  giftType: DonationGiftType;
  giftLabel: string;
  tier: DonationTier;
  tierExpiresAt: string | null;
  isHidden: boolean;
  isCensored: boolean;
  receivedAt: string;
  createdAt: string;
  updatedAt: string;
};

/**
 * Dữ liệu gồm `id`, `donorTitle`, `amount`, `hideAmount`, `giftType`, `giftLabel`, `tier`, `tierExpiresAt`, `message`, `receivedAt`, dùng trong phần xử lý tương ứng của module.
 */
export type DonationPublicFeedItem = {
  id: string;
  donorTitle: string;
  amount: number | null;
  hideAmount: boolean;
  giftType: DonationGiftType;
  giftLabel: string;
  tier: DonationTier;
  tierExpiresAt: string | null;
  message: string;
  receivedAt: string;
};

/**
 * Dữ liệu gồm `id`, `donorTitle`, `amount`, `hideAmount`, `giftLabel`, `tier`, `tierExpiresAt`, `message`, `receivedAt`, dùng trong phần xử lý tương ứng của module.
 */
export type DonationPublicLeaderboardItem = {
  id: string;
  donorTitle: string;
  amount: number | null;
  hideAmount?: boolean;
  giftLabel: string;
  tier: DonationTier;
  tierExpiresAt: string | null;
  message: string;
  receivedAt: string;
};

/**
 * Dữ liệu gồm `date`, `amount`, `count`, dùng trong phần xử lý tương ứng của module.
 */
export type DonationDailyTrend = {
  date: string;
  amount: number;
  count: number;
};

/**
 * Dữ liệu gồm `totalAmount`, `totalCount`, `censoredCount`, `hiddenCount`, `byGift`, `activeTierCounts`, `dailyTrend`, dùng trong phần xử lý tương ứng của module.
 */
export type DonationStats = {
  totalAmount: number;
  totalCount: number;
  censoredCount: number;
  hiddenCount: number;
  byGift: Array<{
    giftType: string;
    giftLabel: string;
    count: number;
    total: number;
  }>;
  activeTierCounts: Record<string, number>;
  dailyTrend?: DonationDailyTrend[];
};

/**
 * Tham số lọc, tìm kiếm hoặc phân trang của giao dịch quyên góp.
 */
export type DonationListParams = {
  page?: number;
  pageSize?: number;
  page_id?: string;
  search?: string;
  ordering?: string;
  tier?: DonationTier | readonly string[];
  isHidden?: boolean;
  isCensored?: boolean;
  dateFrom?: string;
  dateTo?: string;
  owner?: string;
};
