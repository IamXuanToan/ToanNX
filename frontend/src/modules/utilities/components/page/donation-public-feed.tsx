"use client";

import { useSystemNow } from "@/shares/hooks/use-system-now";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Clock, Loader2, Sparkles, Trophy } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";

import { Badge } from "@/shares/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shares/components/ui/tabs";
import { TimestampText } from "@/shares/components/common/timestamp-text";
import { CURRENCY_SYMBOLS } from "@/shares/constants/currency";
import { usePageVisibility } from "@/shares/hooks/use-page-visibility";

import { DONATION_PUBLIC_STALE_MS, UTILITIES_POLLING_MS } from "../../constants/polling";
import { donationKeys } from "@/modules/utilities/constants/query-keys";
import { donationService } from "../../services/donation.service";
import type {
  DonationPublicFeedItem,
  DonationPublicLeaderboardItem,
} from "../../types/donation.types";

/**
 * Component hiển thị Dòng tin Tri ân (Live Ticker) và Bảng Vinh danh (Leaderboard đếm ngược)
 * trên trang Donate công khai. Hỗ trợ Infinite scroll tự động cuộn tải thêm và ẩn số tiền.
 *
 * @param props - Dữ liệu và callback của component, gồm `pageId`, `hideAmount` = false, `preview` = false.
 * @param props.pageId - Khóa chính trang tùy chỉnh liên quan.
 * @param props.hideAmount - Cờ che số tiền trên phần nội dung hiện tại. Mặc định `false`.
 * @param props.preview - Dữ liệu xem trước đã được API hoặc caller dựng. Mặc định `false`.
 * @returns Cây React hiển thị trang tùy chỉnh theo dữ liệu và trạng thái hiện tại.
 */
export function DonationPublicFeed({
  pageId,
  hideAmount = false,
  preview = false,
}: {
  pageId: string;
  hideAmount?: boolean;
  preview?: boolean;
}) {
  const t = useTranslations("utilities.customPages.donation");
  const format = useFormatter();
  const now = useSystemNow(60_000);
  const nowMs = now.getTime();

  const demoLeaderboardItems = useMemo<DonationPublicLeaderboardItem[]>(
    () => [
      {
        id: "demo-gold",
        donorTitle: t("demoFeed.goldDonor"),
        amount: 1000000,
        hideAmount: false,
        giftLabel: t("demoFeed.goldGift"),
        tier: "GOLD",
        tierExpiresAt: new Date(nowMs + 28 * 86400000).toISOString(),
        message: t("demoFeed.goldMessage"),
        receivedAt: new Date(nowMs - 3600000).toISOString(),
      },
      {
        id: "demo-silver",
        donorTitle: t("demoFeed.silverDonor"),
        amount: 500000,
        hideAmount: false,
        giftLabel: t("demoFeed.silverGift"),
        tier: "SILVER",
        tierExpiresAt: new Date(nowMs + 14 * 86400000).toISOString(),
        message: t("demoFeed.silverMessage"),
        receivedAt: new Date(nowMs - 7200000).toISOString(),
      },
      {
        id: "demo-bronze",
        donorTitle: t("demoFeed.bronzeDonor"),
        amount: 100000,
        hideAmount: false,
        giftLabel: t("demoFeed.bronzeGift"),
        tier: "BRONZE",
        tierExpiresAt: new Date(nowMs + 7 * 86400000).toISOString(),
        message: t("demoFeed.bronzeMessage"),
        receivedAt: new Date(nowMs - 14400000).toISOString(),
      },
    ],
    [nowMs, t],
  );

  const demoFeedItems = useMemo<DonationPublicFeedItem[]>(
    () => [
      {
        id: "demo-f-1",
        donorTitle: t("demoFeed.coffeeDonor"),
        amount: 50000,
        hideAmount: false,
        giftType: "COFFEE",
        giftLabel: t("demoFeed.coffeeGift"),
        tier: "NORMAL",
        tierExpiresAt: null,
        message: t("demoFeed.coffeeMessage"),
        receivedAt: new Date(nowMs - 1800000).toISOString(),
      },
      {
        id: "demo-f-2",
        donorTitle: t("demoFeed.goldDonor"),
        amount: 1000000,
        hideAmount: false,
        giftType: "SPECIAL",
        giftLabel: t("demoFeed.goldGift"),
        tier: "GOLD",
        tierExpiresAt: new Date(nowMs + 28 * 86400000).toISOString(),
        message: t("demoFeed.goldMessage"),
        receivedAt: new Date(nowMs - 3600000).toISOString(),
      },
      {
        id: "demo-f-3",
        donorTitle: t("demoFeed.silverDonor"),
        amount: 500000,
        hideAmount: false,
        giftType: "HOTPOT",
        giftLabel: t("demoFeed.silverGift"),
        tier: "SILVER",
        tierExpiresAt: new Date(nowMs + 14 * 86400000).toISOString(),
        message: t("demoFeed.silverMessage"),
        receivedAt: new Date(nowMs - 7200000).toISOString(),
      },
    ],
    [nowMs, t],
  );

  /**
   * Định dạng khoảng thời gian còn lại thành nội dung đếm ngược.
   *
   * @param expiresAt - Mốc hết hạn cần tính thời gian còn lại.
   * @returns Nội dung đếm ngược đã dịch theo ngày/giờ/phút; chuỗi rỗng khi không có hạn, nhãn hết hạn khi thời gian còn lại không dương.
   */
  const getCountdownText = (expiresAt: string | null): string => {
    if (!expiresAt) return "";
    const diff = new Date(expiresAt).getTime() - nowMs;
    if (diff <= 0) return t("countdownExpired");

    const totalMinutes = Math.floor(diff / 60000);
    const days = Math.floor(totalMinutes / (24 * 60));
    const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
    const minutes = totalMinutes % 60;

    if (days > 0) {
      return t("countdownDaysHours", { days, hours });
    }
    if (hours > 0) {
      return t("countdownHoursMinutes", { hours, minutes });
    }
    return t("countdownMinutes", { minutes });
  };

  const hasPageId = Boolean(pageId && pageId.trim() !== "");
  const isPageVisible = usePageVisibility();
  const [activeTab, setActiveTab] = useState<"leaderboard" | "recent">("leaderboard");
  /**
   * Chuyển tab đang chọn và đồng bộ query URL hoặc trạng thái liên quan.
   *
   * @param nextTab - Khóa tab mới được người dùng chọn.
   */
  const handleTabChange = (nextTab: string) => {
    setActiveTab(nextTab === "recent" ? "recent" : "leaderboard");
  };

  // Tải danh sách ban đầu khi có pageId; chỉ polling Feed (60s) khi đang mở tab Ủng hộ gần đây + tab trình duyệt hiện
  const feedPollingActive = hasPageId && activeTab === "recent" && isPageVisible;

  const feedInfiniteQuery = useInfiniteQuery({
    queryKey: donationKeys.feed(pageId),
    /**
     * Thực hiện `donationService.getPublicFeed` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `pageParam` = 1, `signal`.
     * @param options.pageParam - Số trang do truy vấn vô hạn cung cấp cho lần tải hiện tại. Mặc định `1`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `donationService.getPublicFeed`; lỗi API được chuyển tới cơ chế xử lý
     * lỗi của React Query.
     */
    queryFn: ({ pageParam = 1, signal }) =>
      donationService.getPublicFeed(pageId, 20, pageParam, signal),
    initialPageParam: 1,
    /**
     * Đọc dữ liệu `getNextPageParam` phục vụ hiển thị hoặc thao tác trang tùy chỉnh.
     *
     * @param lastPage - Trang dữ liệu cuối cùng đã tải để suy ra trang kế tiếp.
     * @param allPages - Các trang dữ liệu đã tải trong truy vấn vô hạn.
     * @returns Số trang tiếp theo khi còn kết quả, hoặc undefined để React Query dừng tải thêm.
     */
    getNextPageParam: (lastPage, allPages) => {
      return lastPage.length >= 20 ? allPages.length + 1 : undefined;
    },
    enabled: hasPageId,
    staleTime: DONATION_PUBLIC_STALE_MS,
    refetchInterval: feedPollingActive ? UTILITIES_POLLING_MS.donationFeed : false,
    refetchIntervalInBackground: false,
  });

  const feedItems = useMemo(() => {
    return feedInfiniteQuery.data?.pages.flatMap((page) => page) ?? [];
  }, [feedInfiniteQuery.data]);

  // Observer sentinel ở đáy danh sách để kích hoạt tải trang tiếp theo khi cuộn
  const observerRef = useRef<HTMLDivElement>(null);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = feedInfiniteQuery;

  useEffect(() => {
    const el = observerRef.current;
    if (!el || !hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  // Truy vấn Bảng Vinh danh (chỉ polling 120s khi tab Bảng Vinh danh và tab trình duyệt đang mở)
  const leaderboardPollingActive = hasPageId && activeTab === "leaderboard" && isPageVisible;
  const leaderboardQuery = useQuery({
    queryKey: donationKeys.leaderboard(pageId),
    /**
     * Thực hiện `donationService.getPublicLeaderboard` cho truy vấn dữ liệu.
     *
     * @param options - Các tham số của thao tác, gồm `signal`.
     * @param options.signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
     * @returns Dữ liệu phản hồi của `donationService.getPublicLeaderboard`; lỗi API được chuyển tới cơ chế
     * xử lý lỗi của React Query.
     */
    queryFn: ({ signal }) => donationService.getPublicLeaderboard(pageId, signal),
    enabled: hasPageId,
    staleTime: DONATION_PUBLIC_STALE_MS,
    refetchInterval: leaderboardPollingActive ? UTILITIES_POLLING_MS.donationLeaderboard : false,
    refetchIntervalInBackground: false,
  });

  if (!hasPageId && !preview) {
    return null;
  }

  const rawLeaderboardItems = leaderboardQuery.data ?? [];
  const isDemo = preview && feedItems.length === 0 && rawLeaderboardItems.length === 0;

  const effectiveFeedItems = isDemo ? demoFeedItems : feedItems;
  const effectiveLeaderboardItems = isDemo ? demoLeaderboardItems : rawLeaderboardItems;

  // Lọc theo từng bảng vinh danh
  const goldItems = effectiveLeaderboardItems.filter(
    (i) => i.tier === "GOLD" || i.tier === "DIAMOND",
  );
  const silverItems = effectiveLeaderboardItems.filter((i) => i.tier === "SILVER");
  const bronzeItems = effectiveLeaderboardItems.filter((i) => i.tier === "BRONZE");

  if (effectiveFeedItems.length === 0 && effectiveLeaderboardItems.length === 0) {
    return null;
  }

  // Helper kiểm tra giao dịch có cần ẩn số tiền không
  /**
   * Kiểm số tiền của mục hiện tại có bị ẩn theo cấu hình trang.
   *
   * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
   * @returns `true` nếu trang hoặc giao dịch yêu cầu ẩn số tiền, hoặc amount là null.
   */
  const isItemAmountHidden = (item: { hideAmount?: boolean; amount: number | null }) =>
    Boolean(hideAmount || item.hideAmount || item.amount === null);

  return (
    <div className="w-full space-y-4 pt-6">
      {/* Bảng Vinh danh & Lịch sử ủng hộ */}
      <div className="border-border/80 bg-card/80 rounded-2xl border p-3.5 shadow-sm backdrop-blur-xs sm:p-6">
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="leaderboard" className="min-w-0">
              <Trophy className="text-amber-500" aria-hidden />
              <span className="truncate">{t("leaderboardTab")}</span>
            </TabsTrigger>
            <TabsTrigger value="recent" className="min-w-0">
              <Sparkles className="text-primary" aria-hidden />
              <span className="truncate">{t("recentTab")}</span>
            </TabsTrigger>
          </TabsList>

          {/* Tab Bảng Vinh danh */}
          <TabsContent value="leaderboard" className="mt-4 space-y-3 sm:space-y-4">
            {effectiveLeaderboardItems.length === 0 ? (
              <p className="text-muted-foreground py-8 text-center text-xs sm:text-sm">
                {t("leaderboardEmpty")}
              </p>
            ) : (
              <div className="space-y-2.5 sm:space-y-3">
                {/* Bảng Vàng */}
                {goldItems.map((item) => {
                  const hide = isItemAmountHidden(item);
                  return (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-2.5 rounded-xl border border-yellow-500/35 bg-gradient-to-r from-yellow-500/15 via-amber-500/10 to-transparent p-3 shadow-2xs sm:gap-3 sm:p-4"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <Badge className="h-5 shrink-0 bg-yellow-500 px-2 text-xs font-bold text-yellow-950 shadow-2xs">
                            {t("tierGold")}
                          </Badge>
                          <span className="text-foreground text-sm leading-snug font-bold break-words sm:text-base">
                            {item.donorTitle}
                          </span>
                        </div>
                        {item.message && (
                          <p className="text-muted-foreground/90 text-xs leading-relaxed break-words whitespace-pre-line italic sm:text-[13px]">
                            &ldquo;{item.message}&rdquo;
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 space-y-1 text-right whitespace-nowrap">
                        {hide ? (
                          <p className="text-xs font-bold text-yellow-700 sm:text-sm dark:text-yellow-400">
                            {item.giftLabel}
                          </p>
                        ) : (
                          <p className="text-sm font-extrabold text-amber-600 sm:text-base dark:text-amber-400">
                            {format.number(item.amount ?? 0)} {CURRENCY_SYMBOLS.VND}
                          </p>
                        )}
                        {item.tierExpiresAt && (
                          <div className="text-muted-foreground flex items-center justify-end gap-1 text-[11px]">
                            <Clock className="size-3 shrink-0" />
                            <span>{getCountdownText(item.tierExpiresAt)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Bảng Bạc */}
                {silverItems.map((item) => {
                  const hide = isItemAmountHidden(item);
                  return (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-2.5 rounded-xl border border-slate-400/35 bg-gradient-to-r from-slate-300/20 via-slate-200/10 to-transparent p-3 shadow-2xs sm:gap-3 sm:p-4"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <Badge className="h-5 shrink-0 bg-slate-400 px-2 text-xs font-bold text-slate-950 shadow-2xs">
                            {t("tierSilver")}
                          </Badge>
                          <span className="text-foreground text-sm leading-snug font-bold break-words sm:text-base">
                            {item.donorTitle}
                          </span>
                        </div>
                        {item.message && (
                          <p className="text-muted-foreground/90 text-xs leading-relaxed break-words whitespace-pre-line italic sm:text-[13px]">
                            &ldquo;{item.message}&rdquo;
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 space-y-1 text-right whitespace-nowrap">
                        {hide ? (
                          <p className="text-xs font-bold text-slate-700 sm:text-sm dark:text-slate-300">
                            {item.giftLabel}
                          </p>
                        ) : (
                          <p className="text-sm font-extrabold text-slate-800 sm:text-base dark:text-slate-200">
                            {format.number(item.amount ?? 0)} {CURRENCY_SYMBOLS.VND}
                          </p>
                        )}
                        {item.tierExpiresAt && (
                          <div className="text-muted-foreground flex items-center justify-end gap-1 text-[11px]">
                            <Clock className="size-3 shrink-0" />
                            <span>{getCountdownText(item.tierExpiresAt)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Bảng Đồng */}
                {bronzeItems.map((item) => {
                  const hide = isItemAmountHidden(item);
                  return (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-2.5 rounded-xl border border-amber-600/35 bg-gradient-to-r from-amber-600/15 via-amber-700/10 to-transparent p-3 shadow-2xs sm:gap-3 sm:p-4"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <Badge className="h-5 shrink-0 bg-amber-600 px-2 text-xs font-bold text-amber-50 shadow-2xs">
                            {t("tierBronze")}
                          </Badge>
                          <span className="text-foreground text-sm leading-snug font-bold break-words sm:text-base">
                            {item.donorTitle}
                          </span>
                        </div>
                        {item.message && (
                          <p className="text-muted-foreground/90 text-xs leading-relaxed break-words whitespace-pre-line italic sm:text-[13px]">
                            &ldquo;{item.message}&rdquo;
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 space-y-1 text-right whitespace-nowrap">
                        {hide ? (
                          <p className="text-xs font-bold text-amber-700 sm:text-sm dark:text-amber-400">
                            {item.giftLabel}
                          </p>
                        ) : (
                          <p className="text-sm font-extrabold text-amber-700 sm:text-base dark:text-amber-400">
                            {format.number(item.amount ?? 0)} {CURRENCY_SYMBOLS.VND}
                          </p>
                        )}
                        {item.tierExpiresAt && (
                          <div className="text-muted-foreground flex items-center justify-end gap-1 text-[11px]">
                            <Clock className="size-3 shrink-0" />
                            <span>{getCountdownText(item.tierExpiresAt)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Tab Lịch sử gần đây (Infinite Scroll - tự động cuộn tải thêm) */}
          <TabsContent value="recent" className="mt-4">
            <div className="max-h-[480px] space-y-2.5 overflow-y-auto pr-1">
              {effectiveFeedItems.map((item) => {
                const hide = isItemAmountHidden(item);
                return (
                  <div
                    key={item.id}
                    className="border-border/60 bg-muted/20 hover:bg-muted/30 flex items-start justify-between gap-2.5 rounded-xl border p-3 text-xs transition-colors sm:gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-foreground leading-snug font-bold break-words">
                          {item.donorTitle}
                        </span>
                        <span className="text-muted-foreground text-[11px]">•</span>
                        <span className="text-primary leading-snug font-semibold break-words">
                          {item.giftLabel}
                        </span>
                      </div>
                      {item.message && (
                        <p className="text-muted-foreground/90 text-xs leading-relaxed break-words whitespace-pre-line italic">
                          &ldquo;{item.message}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 space-y-0.5 text-right whitespace-nowrap">
                      {!hide && item.amount !== null && (
                        <p className="font-extrabold text-amber-600 dark:text-amber-400">
                          {format.number(item.amount)} {CURRENCY_SYMBOLS.VND}
                        </p>
                      )}
                      <p className="text-muted-foreground text-[11px]">
                        <TimestampText value={item.receivedAt} />
                      </p>
                    </div>
                  </div>
                );
              })}

              {/* Phần tử Sentinel để tự động trigger fetch trang tiếp */}
              {!isDemo && <div ref={observerRef} className="h-4 w-full" />}

              {!isDemo && isFetchingNextPage && (
                <div className="text-muted-foreground flex items-center justify-center gap-2 py-3 text-xs">
                  <Loader2 className="text-primary size-4 animate-spin" />
                  <span>{t("loadingMore")}</span>
                </div>
              )}

              {!hasNextPage && effectiveFeedItems.length > 0 && (
                <p className="text-muted-foreground/60 py-2 text-center text-[11px]">
                  {isDemo ? t("demoFooterHint") : t("endOfFeedHint")}
                </p>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
