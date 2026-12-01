import { expect, test, type Page } from "@playwright/test";

import { keysToCamel } from "../../src/shares/lib/api/case-conversion";
import { makeAffiliate } from "./fixtures/affiliate";
import { loginViaUi } from "./helpers";

test.use({ storageState: { cookies: [], origins: [] } });

test("nhãn lưu DB: thêm, sửa tại dòng, hủy, chọn, F5 và xóa; giữ nháp sản phẩm", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await loginViaUi(page);
  const api = process.env.E2E_API_URL ?? "http://localhost:8002";
  const me = await page.request.get(`${api}/api/v1/system/auth/me`);
  let saved = { ...makeAffiliate(), owner: (await me.json()).data.user };
  const ids: string[] = [];
  page.on("response", async (response) => {
    if (response.url().endsWith("/workspace/workspace-options") && response.status() === 201) {
      ids.push((await response.json()).data.id);
    }
  });
  await page.route(`**/api/v1/utilities/pages/${saved.id}`, async (route) => {
    if (route.request().method() === "PATCH") {
      const patch = keysToCamel<Record<string, unknown>>(route.request().postDataJSON(), {
        opaqueKeys: ["contentConfig", "styleConfig", "responsiveConfig", "content"],
      });
      saved = { ...saved, ...patch };
    }
    await route.fulfill({ json: { success: true, data: saved } });
  });
  const name = `Nhãn QA ${Date.now()}`;
  const renamed = `${name} sửa`;
  const openItem = async () => {
    await page.getByRole("button", { name: "Sửa nội dung", exact: true }).first().click();
    await expect(page.locator("#quick-add-badge-catalog")).toBeVisible();
  };
  const openCatalog = async () => {
    await page.getByRole("button", { name: "Quản lý · Nhãn có sẵn", exact: true }).click();
    return page.getByRole("dialog", { name: "Quản lý · Nhãn có sẵn", exact: true });
  };
  try {
    await page.goto(`/vi/ca-nhan/trang/${saved.id}?mode=edit`);
    await openItem();
    const manager = await openCatalog();
    const input = manager.getByRole("textbox", { name: "Tên danh mục", exact: true });
    await expect(input).toHaveAttribute("maxlength", "40");
    await input.fill(name);
    await input.press("Enter");
    await expect(manager.getByText(name, { exact: true })).toBeVisible();
    await expect(input).toBeFocused();
    const entry = manager.locator("[data-lookup-id]").filter({ hasText: name });
    await entry.getByRole("button", { name: `Sửa · ${name}`, exact: true }).click();
    await input.fill("Nháp hủy");
    await input.press("Escape");
    await expect(manager.getByText(name, { exact: true })).toBeVisible();
    await entry.getByRole("button", { name: `Sửa · ${name}`, exact: true }).click();
    await input.fill(renamed);
    await input.press("Enter");
    await expect(manager.getByText(renamed, { exact: true })).toBeVisible();
    await manager.getByRole("button", { name: "Đóng", exact: true }).click();
    await expect(page.locator("#quick-add-badge")).toHaveValue(renamed);
    await page.getByRole("button", { name: "Lưu thay đổi", exact: true }).click();
    await page.getByRole("button", { name: "Lưu", exact: true }).click();
    await expect
      .poll(
        () => (saved.contentConfig.items[0] as unknown as { badge?: { text: string } }).badge?.text,
      )
      .toBe(renamed);
    await page.reload();
    await openItem();
    await expect(page.locator("#quick-add-badge")).toHaveValue(renamed);
    const reopened = await openCatalog();
    await expect(reopened.getByText(renamed, { exact: true })).toBeVisible();
    await page.setViewportSize({ width: 375, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      375,
    );
    const deleteRow = reopened.locator("[data-lookup-id]").filter({ hasText: renamed });
    await deleteRow.getByRole("button", { name: `Xóa · ${renamed}`, exact: true }).click();
    // Khi alertdialog mở, role dialog của manager bị ẩn khỏi cây accessibility trước khi DELETE xong.
    const deleted = page.waitForResponse(
      (response) =>
        response.request().method() === "DELETE" &&
        response.url().includes("/workspace/workspace-options/"),
    );
    await page.getByRole("alertdialog").getByRole("button", { name: "Xóa", exact: true }).click();
    expect((await deleted).status()).toBe(204);
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(reopened).toBeVisible();
    await expect(reopened.getByText(renamed, { exact: true })).toHaveCount(0);
    const response = await page.request.get(
      `${api}/api/v1/workspace/workspace-options?kind=PAGE_BADGE`,
    );
    expect(
      (await response.json()).data.some((entry: { name: string }) => entry.name === renamed),
    ).toBe(false);
  } finally {
    const csrf =
      (await page.context().cookies()).find((cookie) => cookie.name === "csrftoken")?.value ?? "";
    for (const id of ids)
      await page.request.delete(`${api}/api/v1/workspace/workspace-options/${id}`, {
        headers: { "X-CSRFToken": csrf },
      });
  }
});

/** Mở renderer độc lập để kiểm tra từng bố cục và cấu hình hover thực. */
async function openPublic(page: Page, style: Record<string, unknown>) {
  await page.route("**/api/v1/utilities/pages/public/p/affiliate-qa", (route) =>
    route.fulfill({ json: { success: true, data: makeAffiliate(style) } }),
  );
  await page.goto("/p/affiliate-qa");
  await expect(page.locator("[data-page-product]")).toHaveCount(3);
}

test("bố cục, bề mặt, bo góc và hover đồng bộ; Không có tắt chuyển động con", async ({ page }) => {
  test.setTimeout(90_000);
  for (const layout of ["grid", "list", "links", "carousel_featured"]) {
    await openPublic(page, {
      layout,
      surfaceStyle: "glass",
      cardRadius: "20px",
      hoverEffect: "none",
      containerWidth: "wide",
    });
    const card = page.locator("[data-page-product]").first();
    await expect(card).toHaveCSS("border-radius", "20px");
    await card.hover();
    await expect(card).toHaveCSS("translate", "none");
    await expect(card).toHaveCSS("scale", "none");
    for (const child of await card.locator("img, svg").all()) {
      await expect(child).toHaveCSS("transform", "none");
      await expect(child).toHaveCSS("translate", "none");
    }
    await page.unroute("**/api/v1/utilities/pages/public/p/affiliate-qa");
  }
  for (const surfaceStyle of ["solid", "outline", "soft", "glass", "elevated", "hard_shadow"]) {
    await openPublic(page, { surfaceStyle, cardRadius: "8px" });
    for (const card of await page.locator("[data-page-product]").all())
      await expect(card).toHaveCSS("border-radius", "8px");
    await page.unroute("**/api/v1/utilities/pages/public/p/affiliate-qa");
  }
  for (const hoverEffect of ["lift", "scale", "glow", "shine", "hard_push"]) {
    await openPublic(page, { hoverEffect });
    const card = page.locator("[data-page-product]").first();
    await card.hover();
    await expect
      .poll(() =>
        card.evaluate(
          (el) =>
            getComputedStyle(el).translate !== "none" || getComputedStyle(el).scale !== "none",
        ),
      )
      .toBe(true);
    await page.unroute("**/api/v1/utilities/pages/public/p/affiliate-qa");
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  const reduced = page.locator("[data-page-product]").first();
  await reduced.hover();
  await expect(reduced).toHaveCSS("translate", "none");
  await expect(reduced).toHaveCSS("scale", "none");
});

test("bộ lọc và tìm kiếm giữ sau F5; responsive và footer", async ({ page }) => {
  await openPublic(page, { footerStyle: "pill" });
  await page.getByPlaceholder("Tìm sản phẩm, website, shop…").fill("bàn phím");
  await expect(page.locator("[data-page-product]")).toHaveCount(1);
  await page.reload();
  await expect(page.locator("[data-page-product]")).toHaveCount(1);
  await page.getByRole("button", { name: "Xóa từ khóa", exact: true }).click();
  for (const width of [375, 768, 1366]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    await expect(page.locator("[data-page-product]")).toHaveCount(3);
    if (width === 375) {
      const top = await page
        .locator("[data-page-product]")
        .evaluateAll((elements) =>
          elements.slice(0, 2).map((el) => el.getBoundingClientRect().top),
        );
      expect(top[0]).toBeCloseTo(top[1], 0);
    }
  }
});

test("từng tab trang sản phẩm và các lựa chọn thẻ/khung giữ tab sau F5", async ({ page }) => {
  test.setTimeout(90_000);
  await loginViaUi(page);
  const api = process.env.E2E_API_URL ?? "http://localhost:8002";
  const me = await page.request.get(`${api}/api/v1/system/auth/me`);
  const record = { ...makeAffiliate(), owner: (await me.json()).data.user };
  await page.route(`**/api/v1/utilities/pages/${record.id}`, (route) =>
    route.fulfill({ json: { success: true, data: record } }),
  );
  await page.goto(`/vi/ca-nhan/trang/${record.id}?mode=edit`);
  for (const name of [
    "Sản phẩm & Liên kết",
    "Danh mục",
    "Nền tảng & Website",
    "Giao diện",
    "Cài đặt",
    "Lịch sử thay đổi",
  ]) {
    const tab = page.getByRole("tab", { name, exact: true });
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("link", { name: "Quay lại", exact: true })).toBeVisible();
  }
  await page.getByRole("tab", { name: "Giao diện", exact: true }).click();
  for (const name of ["Nền trang", "Đầu trang", "Thẻ & Hiệu ứng", "Chữ & Khung"]) {
    const tab = page.getByRole("tab", { name, exact: true });
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    if (name === "Nền trang") {
      const mode = page.getByRole("combobox", { name: "Chế độ", exact: true });
      for (const [label, scope] of [
        ["Tối", "dark"],
        ["Sáng", "light"],
      ]) {
        await mode.click();
        await page.getByRole("option", { name: label, exact: true }).click();
        await expect(
          page
            .frameLocator("[data-page-preview-iframe]")
            .locator(`main[data-page-theme="${scope}"]`),
        ).toBeVisible();
      }
    }
    if (name === "Thẻ & Hiệu ứng" || name === "Chữ & Khung") {
      const panel = page.getByRole("tabpanel", { name, exact: true });
      const ids = await panel
        .getByRole("combobox")
        .evaluateAll((elements) => elements.map((el) => el.id));
      for (const id of ids) {
        const select = page.locator(`[id="${id}"]`);
        await select.click();
        const labels = await page.getByRole("option").allTextContents();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("option")).toHaveCount(0);
        for (const label of labels) {
          await select.click();
          await page.getByRole("option", { name: label.trim(), exact: true }).click();
          await expect(select).toHaveText(label.trim());
          await expect(page.getByRole("option")).toHaveCount(0);
        }
      }
    }
  }
  await page.reload();
  await expect(page.getByRole("tab", { name: "Chữ & Khung", exact: true })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});
