import { expect, test } from "@playwright/test";

import { makeAffiliate } from "./fixtures/affiliate";

test.use({ locale: "vi-VN" });

for (const scenario of [
  { name: "mobile", width: 375, preview: false, mode: "light" },
  { name: "desktop", width: 1366, preview: false, mode: "dark" },
  { name: "preview", width: 1366, preview: true, mode: "light" },
]) {
  test(`liên kết tối giản ${scenario.name}: tên và CTA không tranh chiều ngang`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: scenario.width, height: 900 });
    const record = makeAffiliate({ layout: "links", containerWidth: "wide" });
    record.theme.mode = scenario.mode;
    record.contentConfig.platforms[0].code = "qa-shop";
    record.contentConfig.items[0].platform = "qa-shop";
    record.contentConfig.items[0].title = "Bàn phím cơ Rainy75 Pro - Bàn Nhôm CNC 3 Mode";
    record.contentConfig.items[0].buttonConfig.label = "Mua trên Shopee";
    record.contentConfig.items[1].imageUrl = "";
    record.contentConfig.items[1].buttonConfig.openInNewTab = false;
    record.contentConfig.items[2].buttonConfig.label =
      "Xem chi tiết sản phẩm và ưu đãi mới nhất tại cửa hàng chính hãng";
    await page.route("**/api/v1/utilities/pages/public/p/affiliate-qa", (route) =>
      route.fulfill({ json: { success: true, data: record } }),
    );
    await page.goto("/p/affiliate-qa");
    const cards = page.locator("[data-page-product]");
    await expect(cards).toHaveCount(3);
    if (scenario.preview) {
      await page.locator("main[data-page-theme]").evaluate((element) => {
        element.style.width = "390px";
        element.style.maxWidth = "100%";
        element.style.marginInline = "auto";
      });
    }

    const first = cards.first();
    const title = first.getByText(record.contentConfig.items[0].title, { exact: true });
    const action = first.getByText("Mua trên Shopee", { exact: true });
    const cardBox = await first.boundingBox();
    const titleBox = await title.boundingBox();
    const metadataBox = await first.locator("[data-page-price]").boundingBox();
    const actionBox = await action.boundingBox();
    expect(titleBox!.width).toBeGreaterThan(cardBox!.width - 115);
    expect(actionBox!.y).toBeGreaterThanOrEqual(metadataBox!.y + metadataBox!.height);
    await expect(first.locator("[data-page-product-media] img")).toHaveCSS("width", "80px");
    await expect(first.getByText("0 ₫", { exact: true })).toBeVisible();
    await expect(cards.nth(1).locator("img")).toHaveCount(0);
    await expect(cards.nth(1).locator("[data-page-buy]")).toHaveAttribute("target", "_self");
    await expect(first.locator("[data-page-buy]")).toHaveAttribute("target", "_blank");
    await expect(first.locator("[data-page-buy]")).toHaveAttribute(
      "href",
      "https://example.com/item",
    );
    for (const card of await cards.all()) {
      expect(await card.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
        true,
      );
      await card.locator("[data-page-buy]").focus();
      await expect(card.locator("[data-page-buy]")).toBeFocused();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      scenario.width,
    );
    await page.getByRole("heading", { name: "Sản phẩm kiểm thử", exact: true }).click();
    await page.screenshot({
      path: `test-results/affiliate-minimal-${scenario.name}.png`,
      fullPage: true,
    });
  });
}

test("liên kết tối giản giữ cấu hình ẩn ảnh, ẩn giá và khóa URL không hợp lệ", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 });
  const record = makeAffiliate({ layout: "links", showImage: false, showPrice: false });
  record.contentConfig.items[0].destinationUrl = "javascript:alert(1)";
  await page.route("**/api/v1/utilities/pages/public/p/affiliate-qa", (route) =>
    route.fulfill({ json: { success: true, data: record } }),
  );
  await page.goto("/p/affiliate-qa");
  const cards = page.locator("[data-page-product]");
  await expect(cards).toHaveCount(3);
  await expect(cards.locator("img")).toHaveCount(0);
  await expect(cards.getByText(/₫/)).toHaveCount(0);
  await expect(cards.first().locator("[data-page-buy]")).toBeDisabled();
  await expect(cards.first().getByText("Xem sản phẩm", { exact: true })).toBeVisible();
});
