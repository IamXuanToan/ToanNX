import { expect, test, type Page } from "@playwright/test";

import { makePortfolio } from "./fixtures/portfolio";

/** Mở renderer thật với cấu hình API độc lập để đo CSS của mọi nhóm khối. */
async function openPortfolio(page: Page, style: Record<string, unknown>) {
  await page.route("**/api/v1/utilities/pages/public/p/portfolio-qa", (route) =>
    route.fulfill({
      json: { success: true, data: makePortfolio(style) },
    }),
  );
  await page.goto("/p/portfolio-qa");
  await expect(
    page.getByRole("heading", { name: "Portfolio kiểm thử", exact: true }),
  ).toBeVisible();
}

test("cùng hiệu ứng hover cho liên kết, kinh nghiệm, kỹ năng và dự án; Không có bỏ mọi chuyển động", async ({
  page,
}) => {
  for (const [effect, translate, scale] of [
    ["none", "none", "none"],
    ["lift", "0px -3px", "none"],
    ["scale", "none", "1.02"],
    ["glow", "0px -1px", "none"],
    ["shine", "0px -1px", "none"],
    ["hard_push", "2px 2px", "none"],
  ]) {
    await test.step(effect, async () => {
      await openPortfolio(page, { hoverEffect: effect });
      for (const block of ["link", "experience", "skill", "project"]) {
        const card = page.locator(`[data-page-block="${block}"]`).first();
        await card.hover();
        await expect
          .poll(() =>
            card.evaluate((el) => ({
              translate: getComputedStyle(el).translate,
              scale: getComputedStyle(el).scale,
            })),
          )
          .toEqual({ translate, scale });
        await page.mouse.move(0, 0);
      }
      await page.unroute("**/api/v1/utilities/pages/public/p/portfolio-qa");
    });
  }
});

test("bề mặt và bo góc được áp dụng đồng bộ cho từng nhóm khối", async ({ page }) => {
  for (const surfaceStyle of ["solid", "outline", "soft", "glass", "elevated", "hard_shadow"]) {
    await test.step(surfaceStyle, async () => {
      await openPortfolio(page, { surfaceStyle, cardRadius: "20px" });
      const styles = await page.locator("[data-page-block]").evaluateAll((elements) =>
        elements.map((el) => {
          const css = getComputedStyle(el);
          return {
            background: css.backgroundColor,
            radius: css.borderRadius,
            border: css.borderWidth,
            shadow: css.boxShadow,
          };
        }),
      );
      expect(styles.length).toBeGreaterThanOrEqual(4);
      for (const style of styles) expect(style).toEqual(styles[0]);
      expect(styles[0].radius).toBe("20px");
      await page.unroute("**/api/v1/utilities/pages/public/p/portfolio-qa");
    });
  }
});

test("xuất hiện, nhấn mạnh phối hợp và tôn trọng giảm chuyển động", async ({ page }) => {
  for (const [entranceAnimation, animation] of [
    ["fade_up", "pageFadeUp"],
    ["scale_in", "pageScaleIn"],
    ["blur_in", "pageBlurIn"],
  ]) {
    await openPortfolio(page, {
      entranceAnimation,
      highlightEffect: "pulse_ring",
      hoverEffect: "lift",
    });
    for (const block of ["link", "experience", "skill", "project"]) {
      await expect(page.locator(`[data-page-block="${block}"]`).first()).toHaveCSS(
        "animation-name",
        new RegExp(animation),
      );
    }
    await expect(page.locator('[data-page-block="link"]').first()).toHaveCSS(
      "animation-name",
      /pagePulseRing/,
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    const card = page.locator('[data-page-block="project"]').first();
    await card.hover();
    await expect(card).toHaveCSS("animation-name", "none");
    await expect(card).toHaveCSS("translate", "none");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.unroute("**/api/v1/utilities/pages/public/p/portfolio-qa");
  }
});

test("đầu/cuối/ẩn liên hệ, footer và responsive của kỹ năng", async ({ page }) => {
  for (const width of [375, 768, 1366]) {
    await page.setViewportSize({ width, height: 900 });
    await openPortfolio(page, {
      socialPosition: "bottom",
      footerStyle: "pill",
      containerWidth: "wide",
    });
    const contacts = page.locator("[data-page-contacts]");
    expect(
      await contacts.evaluate((el) =>
        Boolean(
          el.compareDocumentPosition(document.querySelector('[data-page-block="project"]')!) &
          Node.DOCUMENT_POSITION_PRECEDING,
        ),
      ),
    ).toBe(true);
    await expect(page.locator('[data-page-block="skill"]')).toHaveCount(6);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    expect(
      await page
        .locator("footer a")
        .evaluate((el) => parseFloat(getComputedStyle(el).borderRadius)),
    ).toBeGreaterThan(100);
    await page.unroute("**/api/v1/utilities/pages/public/p/portfolio-qa");
  }
  await openPortfolio(page, { socialPosition: "hidden", footerStyle: "hidden" });
  await expect(page.locator("[data-page-contacts]")).toHaveCount(0);
  await expect(page.locator("footer")).toHaveCount(0);
});
