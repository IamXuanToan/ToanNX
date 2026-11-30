import { expect, test, type Page } from "@playwright/test";

import { keysToCamel } from "../../src/shares/lib/api/case-conversion";
import type { PageDetail } from "../../src/modules/utilities/types/page.types";
import { makeAffiliate } from "./fixtures/affiliate";
import { loginViaUi } from "./helpers";

test.use({ storageState: { cookies: [], origins: [] } });

async function openEditor(page: Page) {
  await loginViaUi(page);
  const me = await page.request.get(
    (process.env.E2E_API_URL ?? "http://localhost:8002") + "/api/v1/system/auth/me",
  );
  let saved = { ...makeAffiliate(), owner: (await me.json()).data.user } as unknown as PageDetail;
  saved.contentConfig = {
    ...saved.contentConfig,
    platforms: [
      {
        id: "source",
        name: "Source",
        code: "source",
        urlPattern: "",
        websiteUrl: "https://example.com",
        color: "#123456",
        iconUrl: "",
        isVisible: true,
        sortOrder: 0,
      },
    ],
    items: (saved.contentConfig as { items: Record<string, unknown>[] }).items.map((item) => ({
      ...item,
      platform: "source",
    })),
  };
  let writes = 0;
  await page.route("**/api/v1/utilities/pages/" + saved.id, async (route) => {
    if (route.request().method() === "PATCH") {
      saved = {
        ...saved,
        ...keysToCamel<Record<string, unknown>>(route.request().postDataJSON(), {
          opaqueKeys: ["contentConfig", "styleConfig", "responsiveConfig", "content"],
        }),
      };
      writes++;
    }
    await route.fulfill({ json: { success: true, data: saved } });
  });
  await page.goto("/vi/ca-nhan/trang/" + saved.id + "?mode=edit&tab=platforms");
  await expect(
    page.getByRole("button", { name: "Sửa nền tảng · Source", exact: true }),
  ).toBeVisible();
  return { saved: () => saved, writes: () => writes };
}

test("Nền tảng: Hủy đủ trường, validate tại dòng, đổi mã giữ liên kết, thêm/xóa và F5", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const state = await openEditor(page);
  const edit = () => page.getByRole("button", { name: "Sửa nền tảng · Source", exact: true });
  await edit().click();
  let form = page.locator("[data-platform-form]");
  await form.getByLabel("Website chính", { exact: true }).fill("https://draft.example");
  await form.locator('input[id$="-color"]').fill("#ABCDEF");
  await form.getByLabel("Ảnh biểu tượng riêng", { exact: true }).fill("/brand/logo.png");
  await form.getByLabel("Tên nền tảng", { exact: true }).press("Escape");
  await expect(edit()).toBeFocused();
  await edit().click();
  form = page.locator("[data-platform-form]");
  await expect(form.getByLabel("Website chính", { exact: true })).toHaveValue(
    "https://example.com",
  );
  await expect(form.locator('input[id$="-color"]')).toHaveValue("#123456");
  await expect(form.getByLabel("Ảnh biểu tượng riêng", { exact: true })).toHaveValue("");
  await form.getByRole("button", { name: "Nhận diện liên kết nâng cao", exact: true }).click();
  await form.getByLabel("Mẫu URL (Regex)", { exact: true }).fill("[(");
  await form.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(form.getByRole("alert")).toBeVisible();
  expect(state.writes()).toBe(0);
  await form.getByLabel("Mẫu URL (Regex)", { exact: true }).fill("");
  await form.getByLabel("Mã nền tảng", { exact: true }).fill("new_source");
  await form.getByLabel("Tên nền tảng", { exact: true }).fill("New Source");
  await form.getByRole("button", { name: "Lưu", exact: true }).click();
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect
    .poll(
      () => (state.saved().contentConfig as { items: { platform: string }[] }).items[0].platform,
    )
    .toBe("new_source");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Sửa nền tảng · New Source", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Thêm nền tảng", exact: true }).click();
  form = page.locator("[data-platform-form]");
  await form.getByLabel("Tên nền tảng", { exact: true }).fill("My Website");
  await form.getByLabel("Website chính", { exact: true }).fill("https://my.example");
  await form.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Sửa nền tảng · My Website", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Kiểm thử nhận diện URL theo cấu hình của trang", exact: true })
    .click();
  await page
    .getByLabel("Dán thử URL sản phẩm vào đây để kiểm tra...", { exact: true })
    .fill("https://my.example/page");
  await expect(page.getByRole("status").filter({ hasText: "My Website" })).toContainText(
    "My Website",
  );
  await page.getByRole("button", { name: "Xóa nền tảng · New Source", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Xoá", exact: true }).click();
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect
    .poll(
      () => (state.saved().contentConfig as { items: { platform: string }[] }).items[0].platform,
    )
    .toBe("custom");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Sửa nền tảng · My Website", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Sửa nền tảng · New Source", exact: true }),
  ).toHaveCount(0);
  await page.goto("/vi/ca-nhan/trang/" + state.saved().id + "?tab=platforms");
  await expect(page.getByRole("button", { name: "Thêm nền tảng", exact: true })).toBeDisabled();
});

test("Sản phẩm, website và shop: form phù hợp từng loại, lưu/F5, bốn bố cục và mobile", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const state = await openEditor(page);
  await page.getByRole("tab", { name: "Sản phẩm & Liên kết", exact: true }).click();
  for (const [index, label, kind] of [
    [0, "Website", "website"],
    [1, "Shop / Cửa hàng", "shop"],
  ] as const) {
    await page.getByRole("button", { name: "Sửa nội dung", exact: true }).nth(index).click();
    await page.locator("#quick-add-kind").click();
    await page.getByRole("option", { name: label, exact: true }).click();
    await expect(page.locator("#quick-add-show-price")).toHaveCount(0);
    await page.locator("#quick-add-title").fill(label + " kiểm thử");
    await page.getByRole("button", { name: "Lưu thay đổi", exact: true }).click();
    await expect(page.locator('[data-page-item-kind="' + kind + '"]')).toHaveCount(1);
  }
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect
    .poll(
      () => (state.saved().contentConfig as { items: { linkType?: string }[] }).items[1].linkType,
    )
    .toBe("shop");
  await page.reload();
  await page.getByRole("button", { name: "Sửa nội dung", exact: true }).first().click();
  await expect(page.locator("#quick-add-kind")).toHaveText("Website");
  await expect(page.locator("#quick-add-show-price")).toHaveCount(0);
  await page.getByRole("button", { name: "Hủy", exact: true }).click();
  for (const name of [
    "Sản phẩm & Liên kết",
    "Danh mục",
    "Nền tảng & Website",
    "Giao diện",
    "Cài đặt",
    "Lịch sử thay đổi",
  ]) {
    await page.getByRole("tab", { name, exact: true }).click();
    await expect(page.getByRole("link", { name: "Quay lại", exact: true })).toBeVisible();
  }
  await page.getByRole("tab", { name: "Giao diện", exact: true }).click();
  for (const name of ["Nền trang", "Đầu trang", "Thẻ & Hiệu ứng", "Chữ & Khung"]) {
    await page.getByRole("tab", { name, exact: true }).click();
    await expect(page.getByRole("tabpanel", { name, exact: true })).toBeVisible();
  }
  await page.setViewportSize({ width: 375, height: 900 });
  await page.getByRole("tab", { name: "Nền tảng & Website", exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  for (const layout of ["grid", "list", "links", "carousel_featured"]) {
    const record = {
      ...state.saved(),
      styleConfig: {
        layout,
        hoverEffect: "none",
        entranceAnimation: "none",
        cardRadius: "20px",
        containerWidth: "wide",
      },
    };
    await page.route("**/api/v1/utilities/pages/public/p/affiliate-qa", (route) =>
      route.fulfill({ json: { success: true, data: record } }),
    );
    await page.goto("/p/affiliate-qa");
    await expect(page.locator("[data-page-product]")).toHaveCount(3);
    const website = page.locator('[data-page-item-kind="website"]');
    const shop = page.locator('[data-page-item-kind="shop"]');
    await expect(website).toContainText("Truy cập website");
    await expect(shop).toContainText("Ghé cửa hàng");
    await expect(shop).not.toContainText("250.000");
    await expect(website).toHaveCSS("border-radius", "20px");
    await expect(shop).toHaveCSS("border-radius", "20px");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      375,
    );
    await page.screenshot({
      path: ".playwright-cli/content-" + layout + "-mobile.png",
      fullPage: true,
    });
  }
});

test("Danh mục và nhập/xuất JSON giữ loại nội dung, giá 0, USD và cách mở liên kết", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const state = await openEditor(page);
  await page.getByRole("tab", { name: "Danh mục", exact: true }).click();
  const panel = page.getByRole("tabpanel", { name: "Danh mục", exact: true });
  await panel.getByRole("button", { name: /Sửa/ }).click();
  await panel.getByRole("textbox").last().fill("Danh mục đã sửa");
  await panel.getByRole("textbox").last().press("Enter");
  expect(state.writes()).toBe(0);
  await expect(panel.getByText("Danh mục đã sửa", { exact: true })).toBeVisible();
  await panel.getByRole("button", { name: /Xóa/ }).click();
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect
    .poll(
      () =>
        (state.saved().contentConfig as { items: { categoryId: string }[] }).items[0].categoryId,
    )
    .toBe("");
  await page.getByRole("tab", { name: "Sản phẩm & Liên kết", exact: true }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Xuất file", exact: true }).click(),
  ]);
  const { readFile } = await import("node:fs/promises");
  const exported = JSON.parse(await readFile((await download.path())!, "utf8"));
  expect(exported.items).toHaveLength(3);
  exported.items[0] = {
    ...exported.items[0],
    displayMode: "link",
    linkType: "website",
    priceConfig: { mode: "fixed", amount: 0, currency: "USD" },
    buttonConfig: { label: "Mở website riêng", openInNewTab: false },
  };
  exported.items[1] = { ...exported.items[1], displayMode: "link", linkType: "shop" };
  await page.getByRole("button", { name: "Nhập file", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("#import-json-text").fill(JSON.stringify(exported));
  await dialog.locator("#mode-replace").click();
  await page.setViewportSize({ width: 375, height: 900 });
  await expect(
    dialog.getByRole("button", { name: "Xác nhận nhập (3)", exact: true }),
  ).toBeInViewport();
  await dialog.getByRole("button", { name: "Xác nhận nhập (3)", exact: true }).click();
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect
    .poll(
      () => (state.saved().contentConfig as { items: { linkType?: string }[] }).items[1].linkType,
    )
    .toBe("shop");
  const first = (state.saved().contentConfig as { items: Record<string, unknown>[] }).items[0];
  expect(first).toMatchObject({
    displayMode: "link",
    linkType: "website",
    priceConfig: { amount: 0, currency: "USD" },
    buttonConfig: { label: "Mở website riêng", openInNewTab: false },
  });
  await page.reload();
  await page.getByRole("button", { name: "Sửa nội dung", exact: true }).first().click();
  await expect(page.locator("#quick-add-kind")).toHaveText("Website");
  await expect(page.locator("#quick-add-button-label")).toHaveValue("Mở website riêng");
});

test("API và DB thật: nền tảng, website và cấu hình thẻ giữ sau lưu/F5", async ({ page }) => {
  test.setTimeout(90_000);
  await loginViaUi(page);
  const api = (process.env.E2E_API_URL ?? "http://localhost:8002") + "/api/v1/utilities";
  const paths = await page.request.get(api + "/page-paths?page_size=100");
  expect(paths.ok()).toBe(true);
  const path = (await paths.json()).data.find(
    (entry: { segment: string }) => entry.segment === "p",
  );
  expect(path).toBeTruthy();
  const csrf =
    (await page.context().cookies()).find((cookie) => cookie.name === "csrftoken")?.value ?? "";
  const headers = { "X-CSRFToken": csrf };
  const record = makeAffiliate();
  const created = await page.request.post(api + "/pages", {
    headers,
    data: {
      path_id: path.id,
      title: "QA giao diện nội dung",
      slug: "qa-content-" + Date.now(),
      status: "DRAFT",
      page_type: "AFFILIATE",
      content_config: {
        ...record.contentConfig,
        platforms: [
          {
            id: "source",
            name: "QA Source",
            code: "qa_source",
            websiteUrl: "https://example.com",
            urlPattern: "",
            color: "#123456",
            sortOrder: 0,
            isVisible: true,
          },
        ],
      },
      style_config: record.styleConfig,
    },
  });
  expect(created.status(), await created.text()).toBe(201);
  const id = (await created.json()).data.id;
  try {
    await page.goto("/vi/ca-nhan/trang/" + id + "?mode=edit&tab=platforms");
    await page.getByRole("button", { name: "Sửa nền tảng · QA Source", exact: true }).click();
    const form = page.locator("[data-platform-form]");
    await form.getByLabel("Tên nền tảng", { exact: true }).fill("QA Saved Source");
    await form.locator('input[id$="-color"]').fill("#654321");
    await form.getByRole("button", { name: "Lưu", exact: true }).click();
    await Promise.all([
      page.waitForResponse(
        (response) =>
          response.url().endsWith("/pages/" + id) &&
          response.request().method() === "PATCH" &&
          response.ok(),
      ),
      page.getByRole("button", { name: "Lưu", exact: true }).click(),
    ]);
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Sửa nền tảng · QA Saved Source", exact: true }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Sản phẩm & Liên kết", exact: true }).click();
    await page.getByRole("button", { name: "Sửa nội dung", exact: true }).first().click();
    await page.locator("#quick-add-kind").click();
    await page.getByRole("option", { name: "Website", exact: true }).click();
    await page.getByRole("button", { name: "Lưu thay đổi", exact: true }).click();
    await Promise.all([
      page.waitForResponse(
        (response) =>
          response.url().endsWith("/pages/" + id) &&
          response.request().method() === "PATCH" &&
          response.ok(),
      ),
      page.getByRole("button", { name: "Lưu", exact: true }).click(),
    ]);
    await page.reload();
    await page.getByRole("button", { name: "Sửa nội dung", exact: true }).first().click();
    await expect(page.locator("#quick-add-kind")).toHaveText("Website");
    const response = await page.request.get(api + "/pages/" + id);
    const persisted = (await response.json()).data.content_config;
    expect(persisted.platforms[0]).toMatchObject({ name: "QA Saved Source", color: "#654321" });
    expect(persisted.items[0]).toMatchObject({
      displayMode: "link",
      linkType: "website",
      priceConfig: { mode: "hidden" },
    });
  } finally {
    const removed = await page.request.delete(api + "/pages/" + id, { headers });
    expect(removed.ok(), "Dọn trang QA sau kiểm thử").toBe(true);
  }
});
