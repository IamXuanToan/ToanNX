import { makePortfolio } from "./portfolio";

/** Trang sản phẩm độc lập; danh mục nhãn vẫn gọi API/DB thật trong spec biên tập. */
export function makeAffiliate(style: Record<string, unknown> = {}) {
  return {
    ...makePortfolio(),
    id: "33333333-3333-4333-8333-333333333333",
    title: "Sản phẩm kiểm thử",
    slug: "affiliate-qa",
    pageType: "AFFILIATE",
    avatarUrl: "/brand/logo.png",
    styleConfig: { layout: "grid", hoverEffect: "none", entranceAnimation: "none", ...style },
    contentConfig: {
      categories: [
        { id: "cat-1", name: "Thiết bị", slug: "devices", isVisible: true, sortOrder: 0 },
      ],
      platforms: [{ id: "shop", code: "custom", name: "Cửa hàng", isVisible: true, sortOrder: 0 }],
      items: [
        "Bàn phím cơ kiểm thử",
        "Chuột không dây",
        "Sản phẩm có tên rất dài để kiểm tra xuống dòng trên màn hình nhỏ",
      ].map((title, index) => ({
        id: `item-${index}`,
        title,
        categoryId: "cat-1",
        displayMode: "product",
        destinationUrl: "https://example.com/item",
        platform: "custom",
        imageUrl: "/brand/logo.png",
        priceConfig: {
          mode: "fixed",
          currency: "VND",
          amount: index * 250000,
          originalAmount: index * 300000,
        },
        buttonConfig: { label: "Xem sản phẩm", openInNewTab: true },
        isVisible: true,
        sortOrder: index,
      })),
    },
  };
}
