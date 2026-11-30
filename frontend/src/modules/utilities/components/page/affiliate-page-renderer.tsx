"use client";

import { ArrowUpRight, Search, Sparkles, X } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { PublicPageAvatar } from "./public-page-avatar";
import { PublicPageFooter } from "./public-page-footer";
import { cn } from "cn";

import { Link } from "@/i18n/navigation";
import { Badge } from "@/shares/components/ui/badge";
import { Button } from "@/shares/components/ui/button";
import { Input } from "@/shares/components/ui/input";
import { CURRENCY_CODES } from "@/shares/constants/currency";
import { formatDisplayMoney } from "@/shares/lib/number-format";
import { toSafeHttpUrl, toSafeImageSrc } from "@/shares/lib/safe-url";

import { useResolvedPageTheme } from "../../hooks/use-resolved-page-theme";
import type { AffiliateContentConfig, PublicPage } from "../../types/page.types";
import { useAffiliatePageRenderer } from "./hooks/use-affiliate-page-renderer";
import { AffiliateLinkCard } from "./affiliate-link-card";
import {
  getAffiliatePlatformName,
  resolvePageAffiliatePlatforms,
} from "../../constants/affiliate-platforms";
import { getAffiliateItemKind } from "../../lib/affiliate-item-display";
import { AffiliatePlatformBadge } from "./affiliate-platform-badge";
import { PageBackgroundLayer } from "./page-background-layer";
import { PageShareButton } from "./page-share-button";

/**
 * Hiển thị trang Tiếp thị Liên kết (Affiliate Storefront) công khai với đầy đủ chức năng tìm kiếm,
 * lọc danh mục, hỗ trợ 3 kiểu bố cục (Grid, List, Links) và tối ưu responsive chuẩn sàn TMĐT hiện đại.
 *
 * @param props - Dữ liệu trang công khai.
 * @returns Giao diện trang Affiliate.
 */
export function AffiliatePageRenderer({ page }: { page: PublicPage }) {
  const t = useTranslations("utilities.customPages.storefront");
  const quick = useTranslations("utilities.customPages.quickAdd");
  const platformName = (code: string) =>
    getAffiliatePlatformName(
      code,
      resolvePageAffiliatePlatforms(page.contentConfig as Partial<AffiliateContentConfig>),
      quick("platformCustom"),
    );
  const {
    categories,
    items,
    filteredItems,
    selectedCategory,
    searchQuery,
    setSelectedCategory,
    setSearchQuery,
  } = useAffiliatePageRenderer(page);

  const styleConfig = (page.styleConfig ?? {}) as Record<string, unknown>;
  const responsiveConfig = (page.responsiveConfig ?? {}) as Record<string, unknown>;

  // Lọc bỏ danh mục người dùng tự tạo trùng tên "Tất cả" để tránh lặp 2 nút "Tất cả" đứng cạnh nhau
  const displayCategories = categories.filter(
    (cat) => !["tất cả", "all", "tat ca"].includes(cat.name.trim().toLowerCase()),
  );

  const {
    pageThemeScope,
    buttonStyle,
    appearance,
    surfaceClass,
    hoverClass,
    entranceClass,
    highlightClass,
    customStyle,
    cardRadiusClass,
    containerWidthClass,
  } = useResolvedPageTheme(page);
  const productGapClass = { compact: "gap-2.5", normal: "gap-3.5", relaxed: "gap-5" }[
    appearance.blockSpacing
  ];
  const layout = (styleConfig.layout as string) ?? appearance.layout ?? "grid";
  const showPrice = styleConfig.showPrice !== false && styleConfig.show_price !== false;
  const showImage = styleConfig.showImage !== false && styleConfig.show_image !== false;
  const showSearch = styleConfig.showSearch !== false && styleConfig.show_search !== false;

  const buttonRadiusClass =
    buttonStyle === "square"
      ? "rounded-none"
      : buttonStyle === "pill"
        ? "rounded-full"
        : "rounded-xl";

  const contentConfig = (page.contentConfig ?? {}) as Record<string, unknown>;
  const profileConfig = (contentConfig.profile ?? {}) as Record<string, unknown>;
  const coverUrl =
    page.coverUrl ||
    (contentConfig.coverUrl as string) ||
    (contentConfig.cover_url as string) ||
    (profileConfig.coverUrl as string) ||
    (profileConfig.cover_url as string);
  const avatarUrl =
    page.avatarUrl ||
    (contentConfig.avatarUrl as string) ||
    (contentConfig.avatar_url as string) ||
    (profileConfig.avatarUrl as string) ||
    (profileConfig.avatar_url as string);

  return (
    <main
      style={customStyle}
      data-page-theme={pageThemeScope}
      className="bg-background text-foreground @container relative flex min-h-full flex-col overflow-x-hidden transition-colors duration-200"
    >
      <PageBackgroundLayer
        appearance={appearance}
        backgroundImageUrl={page.backgroundImageUrl}
        alt={page.title}
      />

      {appearance.showShareButton ? (
        <div className="absolute top-4 right-4 z-30">
          <PageShareButton title={page.title} url={page.canonicalUrl} />
        </div>
      ) : null}

      {/* 1. Header ảnh bìa */}
      {coverUrl ? (
        <div
          className={cn(
            "relative z-10 w-full overflow-hidden",
            appearance.coverHeight === "sm"
              ? "h-32 @xl:h-44"
              : appearance.coverHeight === "lg"
                ? "h-52 @xl:h-72"
                : "h-44 @xl:h-60",
          )}
        >
          <Image
            src={coverUrl}
            alt={page.title}
            fill
            sizes="100vw"
            priority
            unoptimized
            className="object-cover"
          />
          {appearance.coverFade ? (
            <div className="from-background/70 absolute inset-0 bg-gradient-to-t to-transparent" />
          ) : null}
        </div>
      ) : null}

      {/* 2. Header thông tin shop / thương hiệu */}
      <header
        className={cn(
          "relative z-20 mx-auto w-full px-4 pt-6 pb-4",
          containerWidthClass,
          appearance.headerLayout === "hero_card" && cn(surfaceClass, cardRadiusClass, "my-5 p-5"),
          appearance.headerLayout === "editorial_left" ? "text-left" : "text-center",
        )}
      >
        {avatarUrl ? (
          <PublicPageAvatar
            className={cn(
              "bg-card relative shrink-0",
              appearance.headerLayout === "editorial_left" ? "mr-auto" : "mx-auto",
              { sm: "size-20", md: "size-24", lg: "size-32" }[appearance.avatarSize],
              { circle: "rounded-full", squircle: "rounded-3xl", square: "rounded-xl" }[
                appearance.avatarShape
              ],
              {
                none: "ring-0",
                solid: "ring-primary/25 ring-4",
                gradient_glow: "ring-primary/50 shadow-[0_0_28px_-4px_var(--primary)] ring-4",
              }[appearance.avatarRing],
              coverUrl && "-mt-16 @xl:-mt-20",
            )}
            src={avatarUrl}
            alt={page.title}
            showBadge={appearance.showVerifiedBadge}
          />
        ) : null}
        {appearance.statusPill ? (
          <Badge variant="secondary" className="mt-3">
            {appearance.statusPill}
          </Badge>
        ) : null}
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight @xl:text-3xl">{page.title}</h1>
        {page.description ? (
          <p className="text-muted-foreground mx-auto mt-2 max-w-2xl text-xs @xl:text-sm">
            {page.description}
          </p>
        ) : null}
      </header>

      {/* 3. Thanh điều khiển: Tìm kiếm & Lọc danh mục */}
      <div
        className={cn(
          "border-border/80 bg-background/90 relative z-20 border-y shadow-2xs backdrop-blur-md",
          appearance.stickyFilterBar && "sticky top-0",
        )}
      >
        <div className={cn("mx-auto w-full px-4 py-2.5 @xl:py-3", containerWidthClass)}>
          {showSearch ? (
            <div className="relative mb-2.5 @xl:mb-3">
              <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
              <Input
                type="text"
                aria-label={t("searchPlaceholder")}
                placeholder={t("searchPlaceholder")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-muted/50 placeholder:text-foreground/65 focus-visible:bg-background border-border/80 focus-visible:border-primary/50 h-10 w-full rounded-full pr-10 pl-10 text-xs shadow-2xs transition-all @xl:h-10 @xl:text-sm"
              />
              {searchQuery ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={t("clearSearch")}
                  onClick={() => setSearchQuery("")}
                  className="text-muted-foreground hover:text-foreground absolute top-1/2 right-0.5 size-10 -translate-y-1/2 rounded-full"
                >
                  <X className="size-3.5" />
                </Button>
              ) : null}
            </div>
          ) : null}

          {displayCategories.length > 0 ? (
            <div className="flex flex-wrap gap-2 pb-0.5">
              <Button
                type="button"
                variant={selectedCategory === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory("all")}
                className="h-10 min-w-0 flex-1 basis-36 rounded-full px-3.5 text-xs font-semibold shadow-2xs transition-all"
              >
                {t("allCategories", { count: items.length })}
              </Button>
              {displayCategories.map((cat) => (
                <Button
                  key={cat.id}
                  type="button"
                  variant={selectedCategory === cat.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(cat.id)}
                  className="h-10 min-w-0 flex-1 basis-36 rounded-full px-3.5 text-xs font-semibold shadow-2xs transition-all"
                >
                  <span className="min-w-0 truncate">{cat.name}</span>
                </Button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* 4. Danh sách sản phẩm */}
      <section
        className={cn(
          "@container relative z-10 mx-auto w-full px-3 pt-6 @xl:px-4",
          containerWidthClass,
        )}
      >
        {filteredItems.length === 0 ? (
          <div className="border-border bg-card text-muted-foreground rounded-2xl border border-dashed p-12 text-center text-sm">
            {t("emptyFiltered")}
          </div>
        ) : layout === "links" ? (
          /* Bố cục Minimal Links */
          <div className={cn("flex flex-col", productGapClass)}>
            {filteredItems.map((item) => {
              if (getAffiliateItemKind(item) !== "product")
                return (
                  <AffiliateLinkCard
                    key={item.id}
                    item={item}
                    compact={true}
                    showImage={showImage}
                    className={cn(
                      surfaceClass,
                      hoverClass,
                      entranceClass,
                      item.badge && highlightClass,
                      cardRadiusClass,
                    )}
                  />
                );
              const safeHref = toSafeHttpUrl(item.destinationUrl, { allowRelative: false });
              const safeImg = toSafeImageSrc(item.imageUrl);
              const content = (
                <>
                  <div className="flex min-w-0 flex-1 items-center gap-3 pr-2 @xl:pr-4">
                    {showImage && safeImg ? (
                      <div className="bg-muted/50 relative size-11 shrink-0 overflow-hidden rounded-lg">
                        <Image
                          src={safeImg}
                          alt={item.title}
                          fill
                          sizes="(max-width: 640px) 45vw, 280px"
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <div className="text-foreground group-hover:text-foreground line-clamp-2 text-sm leading-snug font-semibold transition-colors">
                        {item.title}
                      </div>
                      <p className="text-muted-foreground mt-0.5 text-xs">
                        {showPrice &&
                        item.priceConfig?.mode === "fixed" &&
                        item.priceConfig.amount != null
                          ? `${formatDisplayMoney(item.priceConfig.amount, { currency: item.priceConfig.currency === CURRENCY_CODES.USD ? CURRENCY_CODES.USD : CURRENCY_CODES.VND })} · `
                          : ""}
                        <span className="font-medium uppercase">{item.platform}</span>
                      </p>
                    </div>
                  </div>
                  <div className="text-primary inline-flex shrink-0 items-center gap-1 text-xs font-semibold">
                    <span>{item.buttonConfig?.label || t("viewNow")}</span>
                    <ArrowUpRight className="size-4 transition-transform" />
                  </div>
                </>
              );

              return safeHref ? (
                <Link
                  key={item.id}
                  data-page-product
                  href={safeHref as never}
                  target={item.buttonConfig?.openInNewTab === false ? "_self" : "_blank"}
                  rel="noopener noreferrer nofollow"
                  className={cn(
                    "group relative flex min-h-10 w-full items-center justify-between p-3 text-left font-normal whitespace-normal @xl:p-3.5",
                    surfaceClass,
                    hoverClass,
                    entranceClass,
                    item.badge && highlightClass,
                    cardRadiusClass,
                  )}
                >
                  {content}
                </Link>
              ) : (
                <Button
                  key={item.id}
                  data-page-product
                  type="button"
                  disabled
                  variant="outline"
                  className={cn(
                    "group h-auto w-full items-center justify-between p-3 text-left font-normal whitespace-normal shadow-2xs @xl:p-3.5",
                    cardRadiusClass,
                  )}
                >
                  {content}
                </Button>
              );
            })}
          </div>
        ) : layout === "list" ? (
          /* Bố cục Product List (Hàng ngang) */
          <div className={cn("flex flex-col", productGapClass)}>
            {filteredItems.map((item) => {
              if (getAffiliateItemKind(item) !== "product")
                return (
                  <AffiliateLinkCard
                    key={item.id}
                    item={item}
                    compact={true}
                    showImage={showImage}
                    className={cn(
                      surfaceClass,
                      hoverClass,
                      entranceClass,
                      item.badge && highlightClass,
                      cardRadiusClass,
                    )}
                  />
                );
              const hasDiscount = Boolean(
                item.priceConfig?.originalAmount &&
                item.priceConfig.amount != null &&
                item.priceConfig.originalAmount > item.priceConfig.amount,
              );
              const discountPercent = hasDiscount
                ? Math.round(
                    (1 - item.priceConfig!.amount! / item.priceConfig!.originalAmount!) * 100,
                  )
                : 0;

              const safeHref = toSafeHttpUrl(item.destinationUrl, { allowRelative: false });
              const safeImg = toSafeImageSrc(item.imageUrl);

              return (
                <div
                  key={item.id}
                  data-page-product
                  className={cn(
                    "group flex min-w-0 flex-col gap-3.5 p-3.5 @xl:flex-row @xl:gap-4 @xl:p-4",
                    surfaceClass,
                    hoverClass,
                    entranceClass,
                    item.badge && highlightClass,
                    cardRadiusClass,
                  )}
                >
                  {showImage && safeImg ? (
                    <div className="bg-muted/40 relative aspect-square w-full shrink-0 overflow-hidden rounded-xl @xl:w-36">
                      <Image
                        src={safeImg}
                        alt={item.title}
                        fill
                        sizes="(max-width: 640px) 45vw, 280px"
                        unoptimized
                        className="object-cover transition-transform duration-500 ease-out"
                      />
                      {item.badge ? (
                        <span
                          className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold tracking-tight shadow-xs"
                          style={{
                            backgroundColor: item.badge.bgColor || "#DC2626",
                            color: item.badge.textColor || "#FFFFFF",
                          }}
                        >
                          {item.badge.text}
                        </span>
                      ) : null}
                      {showPrice &&
                      item.priceConfig?.mode === "fixed" &&
                      appearance.showDiscountBadge &&
                      discountPercent > 0 ? (
                        <span className="bg-destructive text-destructive-foreground absolute top-2 right-2 inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-extrabold shadow-xs">
                          -{discountPercent}%
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        {appearance.showPlatformBadge ? (
                          <AffiliatePlatformBadge code={item.platform} config={contentConfig} />
                        ) : null}
                        {item.isFeatured ? (
                          <Badge
                            variant="outline"
                            className="text-primary gap-1 py-0 text-xs font-medium"
                          >
                            <Sparkles className="size-3" />
                            {t("featured")}
                          </Badge>
                        ) : null}
                      </div>
                      <h3 className="text-foreground group-hover:text-foreground mt-2 line-clamp-2 text-sm font-bold transition-colors @xl:text-base">
                        {item.title}
                      </h3>
                      {item.description ? (
                        <p className="text-muted-foreground mt-1 line-clamp-2 text-xs">
                          {item.description}
                        </p>
                      ) : null}
                    </div>
                    <div className="border-border/60 mt-3 flex items-center justify-between border-t pt-2.5">
                      {showPrice &&
                      !["hidden", "view_at_store"].includes(item.priceConfig?.mode) ? (
                        <div>
                          {item.priceConfig?.mode === "fixed" && item.priceConfig.amount != null ? (
                            <div className="flex flex-wrap items-baseline gap-1.5">
                              <span className="text-primary text-base font-extrabold tracking-tight @xl:text-lg">
                                {formatDisplayMoney(item.priceConfig.amount, {
                                  currency:
                                    item.priceConfig.currency === CURRENCY_CODES.USD
                                      ? CURRENCY_CODES.USD
                                      : CURRENCY_CODES.VND,
                                })}
                              </span>
                              {item.priceConfig.originalAmount != null ? (
                                <span className="text-muted-foreground text-xs line-through">
                                  {formatDisplayMoney(item.priceConfig.originalAmount, {
                                    currency:
                                      item.priceConfig.currency === CURRENCY_CODES.USD
                                        ? CURRENCY_CODES.USD
                                        : CURRENCY_CODES.VND,
                                  })}
                                </span>
                              ) : null}
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-xs font-medium">
                              {item.priceConfig?.priceNote ||
                                t("buyNow", { platform: platformName(item.platform) })}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div />
                      )}
                      {safeHref ? (
                        <Button
                          size="sm"
                          asChild
                          className={cn("h-10 gap-1.5 px-3 font-semibold", buttonRadiusClass)}
                        >
                          <Link
                            href={safeHref as never}
                            target={item.buttonConfig?.openInNewTab === false ? "_self" : "_blank"}
                            rel="noopener noreferrer nofollow"
                          >
                            <span>
                              {item.buttonConfig?.label ||
                                t("buyNow", { platform: platformName(item.platform) })}
                            </span>
                            <ArrowUpRight className="size-3.5" />
                          </Link>
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Bố cục Product Grid (Mặc định chuẩn TMĐT) */
          <div
            className={cn(
              productGapClass,
              layout === "carousel_featured"
                ? "flex snap-x snap-mandatory overflow-x-auto pb-3"
                : "grid",
              (responsiveConfig.mobileColumns ?? responsiveConfig.mobile_columns) === 1
                ? "grid-cols-1"
                : "grid-cols-2",
              "@min-[480px]:grid-cols-2 @min-[700px]:grid-cols-3 @min-[920px]:grid-cols-4",
            )}
          >
            {filteredItems.map((item) => {
              if (getAffiliateItemKind(item) !== "product")
                return (
                  <AffiliateLinkCard
                    key={item.id}
                    item={item}
                    compact={false}
                    showImage={showImage}
                    className={cn(
                      surfaceClass,
                      hoverClass,
                      entranceClass,
                      item.badge && highlightClass,
                      cardRadiusClass,
                      layout === "carousel_featured" &&
                        "shrink-0 basis-4/5 snap-start @xl:basis-2/5",
                    )}
                  />
                );
              const hasDiscount = Boolean(
                item.priceConfig?.originalAmount &&
                item.priceConfig.amount != null &&
                item.priceConfig.originalAmount > item.priceConfig.amount,
              );
              const discountPercent = hasDiscount
                ? Math.round(
                    (1 - item.priceConfig!.amount! / item.priceConfig!.originalAmount!) * 100,
                  )
                : 0;

              const safeHref = toSafeHttpUrl(item.destinationUrl, { allowRelative: false });
              const safeImg = toSafeImageSrc(item.imageUrl);

              return (
                <div
                  key={item.id}
                  data-page-product
                  className={cn(
                    "group relative flex min-w-0 flex-col overflow-hidden",
                    layout === "carousel_featured" && "shrink-0 basis-4/5 snap-start @xl:basis-2/5",
                    surfaceClass,
                    hoverClass,
                    entranceClass,
                    item.badge && highlightClass,
                    cardRadiusClass,
                  )}
                >
                  {/* Khung ảnh sản phẩm */}
                  {showImage ? (
                    <div className="bg-muted/40 relative aspect-square w-full overflow-hidden">
                      {safeImg ? (
                        <Image
                          src={safeImg}
                          alt={item.title}
                          fill
                          sizes="(max-width: 640px) 45vw, 280px"
                          unoptimized
                          className="object-cover transition-transform duration-500 ease-out"
                        />
                      ) : (
                        <div className="text-muted-foreground flex size-full items-center justify-center text-xs">
                          {t("noImage")}
                        </div>
                      )}
                      {/* Badge tùy chỉnh (Hot deal, Khuyên dùng...) */}
                      {item.badge ? (
                        <span
                          className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-bold tracking-tight shadow-xs"
                          style={{
                            backgroundColor: item.badge.bgColor || "#DC2626",
                            color: item.badge.textColor || "#FFFFFF",
                          }}
                        >
                          {item.badge.text}
                        </span>
                      ) : null}
                      {/* Badge giảm giá tự động nếu có */}
                      {showPrice &&
                      item.priceConfig?.mode === "fixed" &&
                      appearance.showDiscountBadge &&
                      discountPercent > 0 ? (
                        <span className="bg-destructive text-destructive-foreground absolute top-2 right-2 inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-extrabold shadow-xs">
                          -{discountPercent}%
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  {/* Nội dung thông tin thẻ */}
                  <div className="flex flex-1 flex-col p-2.5 @xl:p-3">
                    <div className="mb-1 flex items-center gap-1">
                      {appearance.showPlatformBadge ? (
                        <AffiliatePlatformBadge code={item.platform} config={contentConfig} />
                      ) : null}
                      {item.isFeatured ? (
                        <span className="text-primary flex items-center gap-0.5 text-xs font-semibold">
                          <Sparkles className="size-2.5" />
                        </span>
                      ) : null}
                    </div>

                    <h3 className="text-foreground group-hover:text-foreground line-clamp-2 min-h-[2rem] text-xs leading-snug font-semibold transition-colors @xl:text-sm">
                      {item.title}
                    </h3>

                    {/* Khu vực giá tiền */}
                    {showPrice && !["hidden", "view_at_store"].includes(item.priceConfig?.mode) ? (
                      <div className="mt-auto pt-2">
                        {item.priceConfig?.mode === "fixed" && item.priceConfig.amount != null ? (
                          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                            <span className="text-destructive text-xs font-extrabold tracking-tight @xl:text-sm">
                              {formatDisplayMoney(item.priceConfig.amount, {
                                currency:
                                  item.priceConfig.currency === CURRENCY_CODES.USD
                                    ? CURRENCY_CODES.USD
                                    : CURRENCY_CODES.VND,
                              })}
                            </span>
                            {item.priceConfig.originalAmount != null ? (
                              <span className="text-muted-foreground text-xs line-through">
                                {formatDisplayMoney(item.priceConfig.originalAmount, {
                                  currency:
                                    item.priceConfig.currency === CURRENCY_CODES.USD
                                      ? CURRENCY_CODES.USD
                                      : CURRENCY_CODES.VND,
                                })}
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          <div className="text-muted-foreground text-xs font-medium @xl:text-xs">
                            {item.priceConfig?.priceNote ||
                              t("buyNow", { platform: platformName(item.platform) })}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="mt-auto pt-1.5" />
                    )}

                    {/* Nút bấm CTA chuẩn E-commerce */}
                    {safeHref ? (
                      <Button
                        size="sm"
                        asChild
                        className={cn(
                          "group/btn mt-2 h-auto min-h-10 w-full gap-1 px-2 py-1.5 text-center text-xs leading-tight font-semibold whitespace-nowrap shadow-2xs @xl:text-xs",
                          buttonRadiusClass,
                        )}
                      >
                        <Link
                          href={safeHref as never}
                          target={item.buttonConfig?.openInNewTab === false ? undefined : "_blank"}
                          rel="noopener noreferrer nofollow"
                        >
                          <span className="min-w-0 truncate">
                            {item.buttonConfig?.label ||
                              t("buyNow", { platform: platformName(item.platform) })}
                          </span>
                          <ArrowUpRight className="size-3.5 shrink-0 transition-transform" />
                        </Link>
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      <PublicPageFooter variant={appearance.footerStyle} />
    </main>
  );
}
