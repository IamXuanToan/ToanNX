import { expect, test } from "@playwright/test";

import { makeAffiliate } from "./fixtures/affiliate";
import type { AffiliateItem } from "../../src/modules/utilities/types/page.types";
import { PRODUCT_BADGE_EFFECTS } from "../../src/modules/utilities/constants/product-badge-effects";

test.use({ locale: "vi-VN" });

test("số lượng danh mục tính nội dung hiển thị, giữ ổn định khi lọc và tìm kiếm", async ({
  page,
}) => {
  const record = makeAffiliate();
  record.contentConfig.categories.push({
    id: "empty",
    name: "Danh mục trống",
    slug: "empty",
    isVisible: true,
    sortOrder: 1,
  });
  record.contentConfig.items[2].isVisible = false;
  record.contentConfig.items[1].categoryId = "";
  await page.route("**/api/v1/utilities/pages/public/p/affiliate-qa", (route) =>
    route.fulfill({ json: { success: true, data: record } }),
  );
  await page.goto("/p/affiliate-qa");
  await expect(page.getByRole("button", { name: "Tất cả (2)", exact: true })).toBeVisible();
  const category = page.getByRole("button", { name: "Thiết bị (1)", exact: true });
  await expect(category).toBeVisible();
  await expect(page.getByRole("button", { name: "Danh mục trống (0)", exact: true })).toBeVisible();
  await category.click();
  await expect(page.locator("[data-page-product]")).toHaveCount(1);
  await page.getByPlaceholder("Tìm sản phẩm, website, shop…").fill("không có kết quả");
  await expect(page.locator("[data-page-product]")).toHaveCount(0);
  await expect(category).toBeVisible();
  await expect(page.getByRole("button", { name: "Tất cả (2)", exact: true })).toBeVisible();
});

test("bộ hiệu ứng nhãn dùng cài đặt chung và tắt cả ánh sáng khi giảm chuyển động", async ({
  page,
}) => {
  let effect: string = "none";
  await page.route("**/api/v1/utilities/pages/public/p/affiliate-qa", (route) => {
    const record = makeAffiliate({ badgeEffect: effect, platformBadgeEffect: effect });
    (record.contentConfig.items[0] as AffiliateItem).badge = { text: "Nổi bật" };
    return route.fulfill({ json: { success: true, data: record } });
  });
  const names = {
    none: "none",
    pulse: "productBadgePulse",
    wiggle: "productBadgeWiggle",
    color_cycle: "productBadgeColor",
    blink: "productBadgeBlink",
    shine: "productBadgeShine",
  };
  for (const selected of PRODUCT_BADGE_EFFECTS) {
    effect = selected;
    await page.goto("/p/affiliate-qa");
    const label = page.locator("[data-page-product-label]").first();
    const platform = page.locator("[data-page-platform-badge]").first();
    await expect(label).toBeVisible();
    if (selected === "shine") {
      expect(await label.evaluate((el) => getComputedStyle(el, "::after").animationName)).toBe(
        names[selected],
      );
      expect(await platform.evaluate((el) => getComputedStyle(el, "::after").animationName)).toBe(
        names[selected],
      );
    } else {
      await expect(label).toHaveCSS("animation-name", names[selected]);
      await expect(platform).toHaveCSS("animation-name", names[selected]);
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(
    await page
      .locator("[data-page-product-label]")
      .first()
      .evaluate((el) => getComputedStyle(el, "::after").animationName),
  ).toBe("none");
  expect(
    await page
      .locator("[data-page-platform-badge]")
      .first()
      .evaluate((el) => getComputedStyle(el, "::after").animationName),
  ).toBe("none");
});

test("giá gốc chỉ hiện khi bật tùy chọn, không tự thêm badge giảm giá", async ({ page }) => {
  let showOriginalPrice = false;
  await page.route("**/api/v1/utilities/pages/public/p/affiliate-qa", (route) =>
    route.fulfill({ json: { success: true, data: makeAffiliate({ showOriginalPrice }) } }),
  );
  await page.goto("/p/affiliate-qa");
  const card = page.locator("[data-page-product]").nth(1);
  await expect(card.locator("[data-page-current-price]")).toHaveCount(1);
  await expect(card.locator("[data-page-original-price]")).toHaveCount(0);
  await expect(card.locator("[data-page-product-label]")).toHaveCount(0);
  showOriginalPrice = true;
  await page.reload();
  await expect(card.locator("[data-page-original-price]")).toHaveCount(1);
  await expect(card.locator("[data-page-product-label]")).toHaveCount(0);
});

test("nhãn nhỏ trên ảnh, nền tảng dưới ảnh và hiệu ứng tôn trọng giảm chuyển động", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 900 });
  const record = makeAffiliate({
    showDiscountBadge: true,
    badgeEffect: "blink",
    hoverEffect: "lift",
  });
  const item = record.contentConfig.items[1] as AffiliateItem;
  item.platform = "tiki";
  item.badge = { text: "Cao cấp", effect: "wiggle" };
  await page.route("**/api/v1/utilities/pages/public/p/affiliate-qa", (route) =>
    route.fulfill({ json: { success: true, data: record } }),
  );
  await page.goto("/p/affiliate-qa");
  const card = page.locator("[data-page-product]").nth(1);
  const label = card.locator("[data-page-product-label]");
  await expect(label).toHaveText("Cao cấp");
  await expect(label).toHaveCSS("height", "16px");
  await expect(label).toHaveCSS("animation-name", "productBadgeWiggle");
  await expect(card.locator("[data-page-product-media] [data-page-platform-badge]")).toHaveCount(0);
  await expect(card.locator("[data-page-product-details] [data-page-platform-badge]")).toHaveCount(
    1,
  );
  await expect(card.locator("[data-page-product-media] [data-page-product-label]")).toHaveCount(1);
  await expect(card.locator("[data-page-product-details] [data-page-product-label]")).toHaveCount(
    0,
  );
  await expect(card.locator("[data-page-original-price]")).toHaveCount(0);
  await expect(card.locator("[data-page-current-price]")).toHaveCSS("font-weight", "700");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(label).toHaveCSS("animation-name", "none");
});

test("khung xem trước hẹp trên desktop giữ số cột mobile và kích thước ảnh", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  for (const columns of [1, 2]) {
    const record = makeAffiliate({ layout: "grid" });
    record.responsiveConfig = { mobileColumns: columns };
    await page.route("**/api/v1/utilities/pages/public/p/affiliate-qa", (route) =>
      route.fulfill({ json: { success: true, data: record } }),
    );
    await page.goto("/p/affiliate-qa");
    const cards = page.locator("[data-page-product]");
    await expect(cards).toHaveCount(3);
    await page.locator("main[data-page-theme]").evaluate((element) => {
      element.style.width = "390px";
      element.style.maxWidth = "100%";
      element.style.marginInline = "auto";
    });
    const first = await cards.nth(0).boundingBox();
    const second = await cards.nth(1).boundingBox();
    if (columns === 2) expect(first!.y).toBeCloseTo(second!.y, 0);
    else expect(second!.y).toBeGreaterThan(first!.y + first!.height);
    const media = await cards.first().locator("[data-page-product-media]").boundingBox();
    expect(media!.height).toBeCloseTo(Math.min(media!.width, 256), 0);
    expect(media!.height).toBeLessThanOrEqual(256);
    await page.screenshot({
      path: `test-results/product-cards-preview-${columns}.png`,
      fullPage: true,
    });
    await page.unroute("**/api/v1/utilities/pages/public/p/affiliate-qa");
  }
});

test("logo riêng bị lỗi vẫn hiện logo Shopee local", async ({ page }) => {
  const record = makeAffiliate({ layout: "grid" });
  record.contentConfig.items[0].platform = "shopee";
  record.contentConfig.platforms = record.contentConfig.platforms.map((platform) => ({
    ...platform,
    code: "shopee",
    iconUrl: "https://example.com/broken-platform-logo.png",
  }));
  await page.route("**/broken-platform-logo.png", (route) => route.fulfill({ status: 404 }));
  await page.route("**/api/v1/utilities/pages/public/p/affiliate-qa", (route) =>
    route.fulfill({ json: { success: true, data: record } }),
  );
  await page.goto("/p/affiliate-qa");
  const logo = page.locator("[data-page-platform-badge]").first().locator("img");
  await expect(logo).toHaveAttribute("src", /\/platforms\/shopee\.png$/);
  await expect
    .poll(() => logo.evaluate((element: HTMLImageElement) => element.naturalWidth))
    .toBeGreaterThan(0);
});

for (const layout of ["list", "grid", "links", "carousel_featured"]) {
  for (const mode of ["light", "dark"]) {
    test(`card sản phẩm gọn ${layout} ${mode} trên mobile`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 900 });
      const record = makeAffiliate({ layout, showPlatformBadge: true, showDiscountBadge: true });
      record.theme = { ...record.theme, mode, primaryColor: "#7C3AED" };
      record.contentConfig.items = ["shopee", "tiktok", "lazada", "tiki"].map((code, index) => ({
        ...record.contentConfig.items[index % 3],
        id: code,
        platform: code,
        title: `Sản phẩm ${code} có tên dài để kiểm tra đủ hai dòng trên điện thoại`,
        badge: {
          text: index === 0 ? "Hot Deal" : "Nhãn ưu đãi với nội dung dài để kiểm tra",
          effect: "none" as const,
        },
        priceConfig: {
          mode: "fixed",
          amount: index * 2350000,
          originalAmount: index * 2500000,
          currency: "VND",
        },
        buttonConfig: { label: `Mua tại ${code}`, openInNewTab: index !== 1 },
      }));
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const remoteIcons: string[] = [];
      page.on("request", (request) => {
        if (request.url().includes("gstatic.com/favicon")) remoteIcons.push(request.url());
      });
      await page.route("**/api/v1/utilities/pages/public/p/affiliate-qa", (route) =>
        route.fulfill({ json: { success: true, data: record } }),
      );
      await page.goto("/p/affiliate-qa");
      const cards = page.locator("[data-page-product]");
      await expect(cards).toHaveCount(4);
      const colors = [
        "rgb(238, 77, 45)",
        "rgb(17, 17, 17)",
        "rgb(15, 20, 109)",
        "rgb(11, 116, 229)",
      ];
      for (let index = 0; index < 4; index++) {
        const card = cards.nth(index);
        const buy = card.locator("[data-page-buy]");
        await expect(buy).toHaveCSS("background-color", colors[index]);
        await expect(buy.locator("img")).toHaveCount(0);
        await expect(buy.locator("svg")).toHaveCount(1);
        await expect(buy).toHaveCSS("height", "40px");
        const logo = card.locator("[data-page-platform-badge] img");
        await expect(
          card.locator("[data-page-product-media] [data-page-platform-badge]"),
        ).toHaveCount(0);
        await expect(card.locator("[data-page-product-label]")).toHaveCSS("height", "16px");
        await expect(
          card.locator("[data-page-product-details] [data-page-platform-badge]"),
        ).toHaveCSS("height", "16px");
        await expect(logo).toHaveAttribute(
          "src",
          new RegExp(`/platforms/${record.contentConfig.items[index].platform}\\.png$`),
        );
        expect(new URL((await logo.getAttribute("src"))!, page.url()).origin).toBe(
          new URL(page.url()).origin,
        );
        await expect
          .poll(() => logo.evaluate((element: HTMLImageElement) => element.naturalWidth))
          .toBeGreaterThan(0);
        await expect(buy).toHaveAttribute("target", index === 1 ? "_self" : "_blank");
        const box = await card.boundingBox();
        if (layout === "grid" || layout === "carousel_featured") {
          const imageBox = await card.locator("[data-page-product-media]").boundingBox();
          expect(imageBox!.height).toBeCloseTo(Math.min(imageBox!.width, 256), 0);
          expect(imageBox!.height).toBeLessThanOrEqual(256);
          expect(box!.height - imageBox!.height).toBeLessThanOrEqual(144);
        } else expect(box!.height).toBeLessThanOrEqual(170);
        expect(await card.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
          true,
        );
        await buy.focus();
        await expect(buy).toBeFocused();
      }
      await expect(cards.first().getByText("0 ₫", { exact: true })).toBeVisible();
      if (layout === "list" || layout === "links") {
        await expect(cards.first().locator("[data-page-product-media]")).toHaveCSS(
          "width",
          layout === "list" ? "96px" : "80px",
        );
      } else {
        const media = await cards.first().locator("[data-page-product-media]").boundingBox();
        const details = await cards.first().locator("[data-page-product-details]").boundingBox();
        expect(details!.y).toBeGreaterThanOrEqual(media!.y + media!.height);
      }
      expect(remoteIcons).toEqual([]);
      expect(errors).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        375,
      );
      await page.getByRole("heading", { name: "Sản phẩm kiểm thử", exact: true }).click();
      await page.screenshot({
        path: `test-results/product-cards-${layout}-${mode}.png`,
        fullPage: true,
      });
    });
  }
}

test("card thiếu ảnh và giá ẩn vẫn gọn; CTA dài có nhãn đầy đủ và URL sai bị khóa", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 900 });
  const record = makeAffiliate({ layout: "grid", showPrice: false });
  record.contentConfig.items[0].imageUrl = "";
  record.contentConfig.items[0].buttonConfig.label =
    "Xem ưu đãi dài của cửa hàng chính hãng và thông tin sản phẩm";
  record.contentConfig.items[1].destinationUrl = "javascript:alert(1)";
  await page.route("**/api/v1/utilities/pages/public/p/affiliate-qa", (route) =>
    route.fulfill({ json: { success: true, data: record } }),
  );
  await page.goto("/p/affiliate-qa");
  const cards = page.locator("[data-page-product]");
  await expect(cards).toHaveCount(3);
  await expect(cards.first().locator("[data-page-product-media]")).toHaveCount(0);
  await expect(cards.locator("[data-page-price]")).toHaveCount(0);
  await expect(cards.first().locator("[data-page-buy]")).toHaveAccessibleName(
    `${record.contentConfig.items[0].buttonConfig.label}: ${record.contentConfig.items[0].title}`,
  );
  await expect(cards.nth(1).locator("[data-page-buy]")).toBeDisabled();
  await cards.first().locator("[data-page-buy]").hover();
  await expect(page.getByRole("tooltip")).toContainText(
    record.contentConfig.items[0].buttonConfig.label,
  );
});
