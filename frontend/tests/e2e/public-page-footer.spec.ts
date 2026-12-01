import { expect, test } from "@playwright/test";

test.use({ locale: "vi-VN" });

/** Hồi quy footer trang quyên góp bằng số đo bố cục thật, không ghi dữ liệu vào DB. */
for (const width of [375, 1366]) {
  for (const scenario of [
    { name: "nội dung ngắn không ảnh bìa", cover: false, long: false, footer: "minimal" },
    { name: "nội dung dài có ảnh bìa", cover: true, long: true, footer: "pill" },
    { name: "ẩn footer", cover: false, long: false, footer: "hidden" },
  ]) {
    test(`footer ${width}px: ${scenario.name}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.route("**/api/v1/utilities/pages/public/p/footer-layout", (route) =>
        route.fulfill({
          json: {
            success: true,
            data: {
              id: "123e4567-e89b-12d3-a456-426614174000",
              segment: "p",
              slug: "footer-layout",
              status: "PUBLISHED",
              preview: false,
              title: "Kiểm tra footer",
              description: scenario.long ? "Nội dung trang quyên góp. ".repeat(200) : "Lời cảm ơn.",
              canonicalUrl: "",
              avatarUrl: null,
              coverUrl: scenario.cover ? "/brand/logo.png" : null,
              theme: { mode: "light" },
              pageType: "DONATION",
              contentConfig: {},
              styleConfig: { footerStyle: scenario.footer },
              responsiveConfig: {},
              content: { type: "doc", content: [] },
            },
          },
        }),
      );
      await page.route("**/api/v1/utilities/pages/*/donations/*", (route) =>
        route.fulfill({ json: { success: true, data: [], meta: {} } }),
      );

      await page.goto("/p/footer-layout");
      await expect(
        page.getByRole("heading", { name: "Kiểm tra footer", exact: true }),
      ).toBeVisible();
      const footer = page.locator("footer");

      if (scenario.footer === "hidden") {
        await expect(footer).toHaveCount(0);
        return;
      }

      await expect(footer).toBeVisible();
      await expect(footer.getByRole("link", { name: /Powered by ToanNX/ })).toHaveAttribute(
        "href",
        "/vi",
      );
      const brandLink = footer.getByRole("link", { name: "Powered by ToanNX", exact: true });
      await expect(brandLink.locator("img")).toBeVisible();
      await expect(
        footer.getByText(String(new Date().getFullYear()), { exact: true }),
      ).toBeVisible();
      await brandLink.focus();
      await expect(brandLink).toBeFocused();
      expect(
        await brandLink.evaluate((element) => element.getBoundingClientRect().height),
      ).toBeGreaterThanOrEqual(40);
      await footer.scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          footer.evaluate((element) => {
            const bottom = element.getBoundingClientRect().bottom + window.scrollY;
            return Math.abs(document.documentElement.scrollHeight - bottom);
          }),
        )
        .toBeLessThanOrEqual(1);

      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      await page.screenshot({ path: `test-results/footer-page-${width}-${scenario.footer}.png` });
    });
  }
}

for (const width of [375, 1366]) {
  for (const theme of ["light", "dark"] as const) {
    test(`footer shortlink ${width}px ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
      await page.route("**/api/v1/utilities/short-links/resolve/footer-layout", (route) =>
        route.fulfill({
          json: {
            success: true,
            data: {
              name: "Kiểm tra footer shortlink",
              description: "Liên kết kiểm thử giao diện",
              destinationUrl: null,
              hasPassword: true,
              autoRedirectSeconds: null,
            },
          },
        }),
      );
      await page.goto("/s/footer-layout");
      const footer = page.locator("footer");
      const link = footer.getByRole("link", { name: "Powered by ToanNX", exact: true });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", "/vi");
      await expect(link.locator("img")).toBeVisible();
      await expect(
        footer.getByText(String(new Date().getFullYear()), { exact: true }),
      ).toBeVisible();
      await link.focus();
      await expect(link).toBeFocused();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      await page.screenshot({ path: `test-results/footer-shortlink-${width}-${theme}.png` });
    });
  }
}
