"use client";

import { useMemo } from "react";

import { useTableState } from "@/shares/hooks/use-table-state";
import { normalizeSearchText } from "@/shares/lib/search-text";

import type { AffiliateCategory, AffiliateItem, PublicPage } from "../../../types/page.types";

/**
 * Hook quản lý trạng thái tìm kiếm tức thì và lọc danh mục cho trang Affiliate công khai.
 *
 * @param page - Dữ liệu trang công khai.
 * @returns Trạng thái lọc, danh mục, và danh sách sản phẩm sau lọc.
 */
export function useAffiliatePageRenderer(page: PublicPage) {
  const table = useTableState({ filterKeys: ["category"], paramPrefix: "store_" });
  const selectedCategory = table.extraFilters.category || "all";
  const searchQuery = table.search.value;
  /**
   * Chọn danh mục sản phẩm và đồng bộ bộ lọc vào URL hiện tại.
   *
   * @param value - Mã danh mục mới; all để bỏ bộ lọc và hiển thị tất cả sản phẩm.
   */
  const setSelectedCategory = (value: string) =>
    table.setFilter("category", value === "all" ? undefined : value);
  const setSearchQuery = table.search.onValueChange;

  const config = page.contentConfig as unknown as Record<string, unknown> | undefined;

  const categories: AffiliateCategory[] = useMemo(() => {
    const rawCategories = (config?.categories ?? []) as Array<Record<string, unknown>>;
    return rawCategories.map((c) => ({
      id: String(c.id ?? ""),
      name: String(c.name ?? ""),
      slug: String(c.slug ?? ""),
      sortOrder: Number(c.sortOrder ?? c.sort_order ?? 0),
      isVisible: c.isVisible !== false && c.is_visible !== false,
    }));
  }, [config?.categories]);

  const items: AffiliateItem[] = useMemo(() => {
    const rawItems = (config?.items ?? []) as Array<Record<string, unknown>>;
    return rawItems
      .filter((item) => item.isVisible !== false && item.is_visible !== false)
      .map((item) => ({
        id: String(item.id ?? ""),
        displayMode: (item.displayMode ?? item.display_mode ?? "product") as "product" | "link",
        linkType: (item.linkType ?? item.link_type) as AffiliateItem["linkType"],
        title: String(item.title ?? ""),
        platform: (item.platform ?? "custom") as AffiliateItem["platform"],
        destinationUrl: String(item.destinationUrl ?? item.destination_url ?? ""),
        imageUrl: item.imageUrl
          ? String(item.imageUrl)
          : item.image_url
            ? String(item.image_url)
            : undefined,
        categoryId: String(item.categoryId ?? item.category_id ?? "default"),
        sortOrder: Number(item.sortOrder ?? item.sort_order ?? 0),
        isFeatured: Boolean(item.isFeatured ?? item.is_featured),
        isVisible: true,
        originalPrice:
          item.originalPrice !== undefined
            ? Number(item.originalPrice)
            : item.original_price !== undefined
              ? Number(item.original_price)
              : undefined,
        salePrice:
          item.salePrice !== undefined
            ? Number(item.salePrice)
            : item.sale_price !== undefined
              ? Number(item.sale_price)
              : undefined,
        discountBadge: item.discountBadge
          ? String(item.discountBadge)
          : item.discount_badge
            ? String(item.discount_badge)
            : undefined,
        priceConfig: (item.priceConfig ??
          item.price_config ?? { mode: "fixed", amount: 0 }) as AffiliateItem["priceConfig"],
        buttonConfig: (item.buttonConfig ??
          item.button_config ??
          {}) as AffiliateItem["buttonConfig"],
        badge: item.badge as AffiliateItem["badge"],
        description: item.description ? String(item.description) : undefined,
      }));
  }, [config?.items]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) counts.set(item.categoryId, (counts.get(item.categoryId) ?? 0) + 1);
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    const query = normalizeSearchText(searchQuery.trim());
    return items.filter((item) => {
      const matchCat = selectedCategory === "all" || item.categoryId === selectedCategory;
      if (!matchCat) return false;
      if (!query) return true;
      const targetText = `${item.title} ${item.description ?? ""} ${item.platform}`;
      return normalizeSearchText(targetText).includes(query);
    });
  }, [items, selectedCategory, searchQuery]);

  return {
    categories,
    categoryCounts,
    items,
    filteredItems,
    selectedCategory,
    searchQuery,
    setSelectedCategory,
    setSearchQuery,
  };
}
