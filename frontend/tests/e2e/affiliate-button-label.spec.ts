import { expect, test } from "@playwright/test";

import { DEFAULT_AFFILIATE_PLATFORMS } from "../../src/modules/utilities/constants/affiliate-platforms";
import { makeAffiliate } from "./fixtures/affiliate";

test.use({ locale: "vi-VN" });

for (const editing of [false, true]) {
  test(`nhãn nút theo sàn, ghi đè và Dùng gợi ý khi ${editing ? "sửa" : "thêm"} sản phẩm`, async ({
    page,
    baseURL,
  }) => {
    await page.setViewportSize({ width: 375, height: 900 });
    const record = makeAffiliate();
    record.contentConfig.platforms = DEFAULT_AFFILIATE_PLATFORMS;
    const user = {
      ...record.owner,
      id: "11111111-1111-4111-8111-111111111111",
      isActive: true,
      isSuperuser: true,
      isStaff: true,
      isNovel: false,
      isVerified: true,
      avatar: null,
      emailVerifiedAt: null,
      lastLogin: null,
      lastSeenAt: null,
      dateJoined: "2026-01-01T00:00:00Z",
    };
    record.owner = user;
    const writes: string[] = [];
    await page.context().addCookies([{ name: "session_hint", value: "1", url: baseURL! }]);
    await page.route("**/api/v1/**", (route) => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      if (request.method() !== "GET") writes.push(`${request.method()} ${path}`);
      const data = path.endsWith("/system/auth/me")
        ? { user, roles: [], permissions: [] }
        : path.endsWith(`/utilities/pages/${record.id}`)
          ? record
          : path.endsWith("/utilities/page-paths")
            ? [record.path]
            : [];
      return route.fulfill({ json: { success: true, data } });
    });
    await page.goto(`/vi/ca-nhan/trang/${record.id}?mode=edit`);
    if (editing)
      await page.getByRole("button", { name: "Sửa nội dung", exact: true }).first().click();
    else await page.getByRole("button", { name: "Thêm nội dung", exact: true }).click();
    const dialog = page.getByRole("dialog");
    const field = dialog.locator("#quick-add-button-label");
    await expect(field).toHaveValue("Xem sản phẩm");
    const choosePlatform = async (name: string) => {
      await dialog.locator("#quick-add-platform").click();
      await page.getByRole("option", { name, exact: true }).click();
      await expect(page.locator('[data-slot="popover-content"]')).toHaveCount(0);
    };
    await choosePlatform("Shopee");
    await expect(field).toHaveValue("Mua tại Shopee");
    await field.fill("Ưu đãi của tôi");
    await choosePlatform("Tiki");
    await expect(field).toHaveValue("Ưu đãi của tôi");
    await expect(dialog.locator("#quick-add-button-label-hint")).toContainText("Mua tại Tiki");
    await dialog.getByRole("button", { name: "Dùng gợi ý", exact: true }).click();
    await expect(field).toHaveValue("Mua tại Tiki");
    await expect(field).toBeFocused();
    await choosePlatform("TikTok Shop");
    await expect(field).toHaveValue("Mua tại TikTok Shop");
    await dialog.locator("#quick-add-badge").fill("Cao cấp");
    await dialog.locator("#quick-add-badge-effect").click();
    await page.getByRole("option", { name: "Rung nhẹ", exact: true }).click();
    await expect(page.locator('[data-slot="popover-content"]')).toHaveCount(0);
    const badge = dialog.locator("[data-page-product-label]");
    await expect(badge).toHaveText("Cao cấp");
    await expect(badge).toHaveClass(/product-badge-effect-wiggle/);
    await expect(dialog.getByRole("button", { name: "Tùy chỉnh màu nhãn" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      375,
    );
    await page.screenshot({
      path: `test-results/affiliate-button-label-${editing ? "edit" : "add"}.png`,
    });
    expect(writes).toEqual([]);
    if (editing) {
      await page.goto(`/vi/ca-nhan/trang/${record.id}?mode=edit&tab=design&design=blocks`);
      await page.getByRole("button", { name: "Thông tin hiển thị thêm", exact: true }).click();
      const platformEffect = page.getByLabel("Hiệu ứng nền tảng", { exact: true });
      await expect(platformEffect).toContainText("Ánh sáng lướt");
      await platformEffect.click();
      await page.getByRole("option", { name: "Rung nhẹ", exact: true }).click();
      await expect(platformEffect).toContainText("Rung nhẹ");
      expect(writes).toEqual([]);
    }
  });
}
