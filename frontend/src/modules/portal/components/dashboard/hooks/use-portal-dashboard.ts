"use client";

import { useFormatter, useTranslations } from "next-intl";
import { toast } from "sonner";

import { useRouter } from "@/i18n/navigation";
import { useFinanceDashboard } from "@/modules/finance/components/dashboard/hooks/use-finance-dashboard";
import { useCurrentUser } from "@/modules/system/hooks/use-current-user";
import { useDonationStats } from "@/modules/utilities/hooks/use-donation-stats";
import { usePages } from "@/modules/utilities/hooks/use-pages";
import { useShortLinks } from "@/modules/utilities/hooks/use-short-links";
import { useShortLinkStats } from "@/modules/utilities/hooks/use-short-link-stats";

import { DASHBOARD_RECENT_LIMIT } from "../../../constants/dashboard";
import { PORTAL_ROUTES } from "../../../constants/routes";

/**
 * Hook dữ liệu hợp nhất cho Client Portal Dashboard:
 * Tải danh sách Trang, Link rút gọn, Thống kê Quyên góp cá nhân và Dữ liệu Dashboard Tài chính
 * (tôn trọng từng cờ quyền để không gọi API dư thừa).
 *
 * @param options - Cờ quyền đọc của trang.
 * @param options.canReadPages - Đọc trang gần đây và tổng số trang; mặc định false. Mặc định `false`.
 * @param options.canReadShortLinks - Đọc link gần đây, tổng hợp và top; mặc định false. Mặc định `false`.
 * @param options.canReadDonations - Đọc thống kê ủng hộ; mặc định false. Mặc định `false`.
 * @param options.canReadFinanceReports - Tải dữ liệu báo cáo tài chính; mặc định false. Mặc định `false`.
 * @returns State hợp nhất và handler điều hướng cho `PortalDashboard`.
 */
export function usePortalDashboard({
  canReadPages = false,
  canReadShortLinks = false,
  canReadDonations = false,
  canReadFinanceReports = false,
}: {
  /** Đọc trang gần đây và tổng số trang; mặc định false. */
  canReadPages?: boolean;
  /** Đọc link gần đây, tổng hợp và top; mặc định false. */
  canReadShortLinks?: boolean;
  /** Đọc thống kê ủng hộ; mặc định false. */
  canReadDonations?: boolean;
  /** Tải dữ liệu báo cáo tài chính; mặc định false. */
  canReadFinanceReports?: boolean;
}) {
  const t = useTranslations("portal.dashboard");
  const format = useFormatter();
  const router = useRouter();
  const { data: currentUser } = useCurrentUser();
  const userId = currentUser?.user.id;

  const finance = useFinanceDashboard({ enabled: canReadFinanceReports });

  const recentFilters = { owner: userId ? [userId] : undefined, pageSize: DASHBOARD_RECENT_LIMIT };
  const pagesQuery = usePages(recentFilters, { enabled: Boolean(userId) && canReadPages });
  const linksQuery = useShortLinks(recentFilters, {
    enabled: Boolean(userId) && canReadShortLinks,
  });
  const shortLinkStatsQuery = useShortLinkStats(userId, canReadShortLinks);
  const donationStatsQuery = useDonationStats(
    { owner: userId },
    Boolean(userId) && canReadDonations,
  );

  const pages = (pagesQuery.data?.items ?? []).filter((p) => !userId || p.owner.id === userId);
  const links = (linksQuery.data?.items ?? []).filter((l) => !userId || l.owner.id === userId);
  const totalPages = pagesQuery.data?.pagination.total ?? 0;
  const totalLinks = shortLinkStatsQuery.data?.total ?? 0;
  const totalClicks = shortLinkStatsQuery.data?.totalClicks ?? 0;
  const topLinks = shortLinkStatsQuery.data?.topLinks ?? [];

  /**
   * Chỉ báo sao chép thành công sau khi trình duyệt xác nhận đã ghi clipboard.
   *
   * @param text - URL công khai cần sao chép.
   * @returns Promise luôn được xử lý; thất bại hiện thông báo để người dùng thử lại.
   */
  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t("copied"));
    } catch {
      toast.error(t("copyFailed"));
    }
  };

  /**
   * Định dạng tháng cho biểu đồ.
   *
   * @param month - Tháng từ 1 tới 12.
   * @returns Tên tháng ngắn theo locale.
   */
  const monthLabel = (month: number) =>
    format.dateTime(new Date(finance.year, month - 1, 1), { month: "short" });

  /**
   * Mở báo cáo theo năm đang xem và tháng được bấm.
   *
   * @param month - Tháng của điểm trên biểu đồ.
   */
  const openMonthReport = (month: number) =>
    router.push({
      pathname: PORTAL_ROUTES.financeReports,
      query: {
        year: String(finance.year),
        month: String(month),
      },
    });

  return {
    currentUser,
    finance,
    pages,
    links,
    totalPages,
    totalLinks,
    totalClicks,
    topLinks,
    pagesQuery,
    linksQuery,
    shortLinkStatsQuery,
    donationStats: donationStatsQuery.data,
    donationStatsQuery,
    handleCopy,
    monthLabel,
    openMonthReport,
  };
}
