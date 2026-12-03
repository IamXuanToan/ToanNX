"use client";

import { Search, X } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { PublicPageAvatar } from "./public-page-avatar";
import { PublicPageFooter } from "./public-page-footer";
import { cn } from "cn";

import { Badge } from "@/shares/components/ui/badge";
import { Button } from "@/shares/components/ui/button";
import { Input } from "@/shares/components/ui/input";

import { useResolvedPageTheme } from "../../hooks/use-resolved-page-theme";
import type { AffiliateContentConfig, PublicPage } from "../../types/page.types";
import { useAffiliatePageRenderer } from "./hooks/use-affiliate-page-renderer";
import { AffiliateLinkCard } from "./affiliate-link-card";
import { AffiliateProductCard } from "./affiliate-product-card";
import { getAffiliateItemKind } from "../../lib/affiliate-item-display";
import { PageBackgroundLayer } from "./page-background-layer";
import { PageShareButton } from "./page-share-button";

/**
 * Hiển thị trang Tiếp thị Liên kết (Affiliate Storefront) công khai với đầy đủ chức năng tìm kiếm,
 * lọc danh mục, hỗ trợ 3 kiểu bố cục (Grid, List, Links) và tối ưu responsive chuẩn sàn TMĐT hiện đại.
 *
 * @param props - Dữ liệu trang công khai.
 * @param props.page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
 * @returns Giao diện trang Affiliate.
 */
export function AffiliatePageRenderer({ page }: { page: PublicPage }) {
  const t = useTranslations("utilities.customPages.storefront");
  const {
    categories,
    categoryCounts,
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
  const productGapClass = { compact: "gap-2", normal: "gap-3", relaxed: "gap-4" }[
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
          <PageShareButton
            title={page.title}
            url={page.canonicalUrl}
            preview={Boolean(page.preview)}
          />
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
                  <span className="shrink-0">
                    {t("categoryCount", { count: categoryCounts.get(cat.id) ?? 0 })}
                  </span>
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
          <div className="border-border bg-card text-muted-foreground rounded-2xl border border-dashed p-8 text-center text-sm">
            {t("emptyFiltered")}
          </div>
        ) : (
          <div
            className={cn(
              productGapClass,
              layout === "list" || layout === "links"
                ? "flex flex-col"
                : layout === "carousel_featured"
                  ? "flex snap-x snap-mandatory overflow-x-auto pb-3"
                  : cn(
                      "grid",
                      (responsiveConfig.mobileColumns ?? responsiveConfig.mobile_columns) === 1
                        ? "grid-cols-1"
                        : "grid-cols-2",
                      "@min-[480px]:grid-cols-2 @min-[700px]:grid-cols-3 @min-[920px]:grid-cols-4",
                    ),
            )}
          >
            {filteredItems.map((item) => {
              const classes = cn(
                surfaceClass,
                hoverClass,
                entranceClass,
                getAffiliateItemKind(item) !== "product" && item.badge && highlightClass,
                cardRadiusClass,
                layout === "carousel_featured" && "shrink-0 basis-2/3 snap-start @xl:basis-1/3",
              );
              return getAffiliateItemKind(item) !== "product" ? (
                <AffiliateLinkCard
                  key={item.id}
                  item={item}
                  compact={layout === "list" || layout === "links"}
                  showImage={showImage}
                  className={classes}
                />
              ) : (
                <AffiliateProductCard
                  key={item.id}
                  item={item}
                  config={page.contentConfig as Partial<AffiliateContentConfig>}
                  layout={layout}
                  showImage={showImage}
                  showPrice={showPrice}
                  showPlatformBadge={appearance.showPlatformBadge}
                  showDiscountBadge={appearance.showDiscountBadge}
                  showOriginalPrice={appearance.showOriginalPrice}
                  badgeEffect={appearance.badgeEffect}
                  platformBadgeEffect={appearance.platformBadgeEffect}
                  imageAspectRatio={appearance.imageAspectRatio}
                  className={classes}
                  buttonClassName={buttonRadiusClass}
                />
              );
            })}
          </div>
        )}
      </section>
      <PublicPageFooter variant={appearance.footerStyle} />
    </main>
  );
}
