import { expect, test, type Page } from "@playwright/test";
import { loginViaUi } from "./helpers";

const createPath = "/vi/ca-nhan/dich-vu/tao-moi";
const prefix = `E2E-service-${Date.now()}`;

async function choose(page: Page, field: string, option: string) {
  await page.getByRole("combobox", { name: field, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

test("CRUD dịch vụ, shortcode, lỗi đúng ô và responsive", async ({ page }) => {
  const failures: string[] = [];
  const cleanup: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") failures.push(message.text());
  });
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("response", async (response) => {
    if (response.status() >= 500) failures.push(`${response.status()} ${response.url()}`);
    if (
      response.status() === 201 &&
      response.request().method() === "POST" &&
      /\/workspace\/(subscriptions|workspace-options|subscription-providers)$/.test(response.url())
    ) {
      const entry = (await response.json()).data;
      if (entry.name?.startsWith(prefix)) cleanup.unshift(`${response.url()}/${entry.id}`);
    }
  });
  await page.goto(createPath, { waitUntil: "domcontentloaded" });
  await expect(
    page
      .getByLabel("Tên dịch vụ", { exact: true })
      .or(page.getByLabel("Email hoặc tên đăng nhập", { exact: true })),
  ).toBeVisible();
  if (page.url().includes("dang-nhap")) {
    await loginViaUi(page);
    await page.goto(createPath);
  }
  try {
    await page.getByRole("button", { name: "Lưu", exact: true }).click();
    await expect(page.getByLabel("Tên dịch vụ", { exact: true })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(page.getByLabel("Phí định kỳ (nguyên tệ)", { exact: true })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await page.getByLabel("Tên dịch vụ", { exact: true }).fill(prefix);
    await page.getByLabel("Phí định kỳ (nguyên tệ)", { exact: true }).fill("0");
    await expect(page.getByLabel("Trang quản lý dịch vụ", { exact: true })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Mở nhanh", exact: true })).toBeDisabled();
    await page.getByRole("button", { name: "Quản lý · Nhà cung cấp", exact: true }).click();
    const providers = page.getByRole("dialog");
    await providers.getByLabel("Tên danh mục", { exact: true }).fill(prefix + "-provider");
    await providers
      .getByLabel("Trang quản lý dịch vụ", { exact: true })
      .fill("https://example.com/billing");
    await providers.getByRole("button", { name: "Thêm", exact: true }).click();
    await expect(
      providers.getByRole("button", { name: "Sửa · " + prefix + "-provider", exact: true }),
    ).toBeVisible();
    await providers.getByRole("button", { name: "Đóng", exact: true }).click();
    await providers.waitFor({ state: "hidden" });
    await expect(page.getByLabel("Trang quản lý dịch vụ", { exact: true })).toHaveValue(
      "https://example.com/billing",
    );
    await expect(page.getByRole("link", { name: "Mở nhanh", exact: true })).toHaveAttribute(
      "href",
      "https://example.com/billing",
    );
    await expect(page.getByRole("link", { name: "Mở nhanh", exact: true })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );

    await page.getByRole("button", { name: "Quản lý · Nhóm dịch vụ", exact: true }).click();
    const dialog = page.getByRole("dialog");
    const inputBox = await dialog.getByLabel("Tên danh mục", { exact: true }).boundingBox();
    const scrollBox = await dialog.locator(".overflow-y-auto").first().boundingBox();
    expect(inputBox!.x - 3).toBeGreaterThanOrEqual(scrollBox!.x);
    expect(inputBox!.x + inputBox!.width + 3).toBeLessThanOrEqual(scrollBox!.x + scrollBox!.width);
    await page.screenshot({ path: ".playwright-cli/subscription-focus-ring.png" });
    await expect(
      dialog.getByRole("button", { name: "Sửa · Hosting / VPS", exact: true }),
    ).toBeEnabled();
    await dialog.getByLabel("Tên danh mục", { exact: true }).fill(prefix + "-group");
    await dialog.getByRole("button", { name: "Thêm", exact: true }).click();
    await expect(
      dialog.getByRole("button", { name: "Sửa · " + prefix + "-group", exact: true }),
    ).toBeVisible();
    await dialog.getByRole("button", { name: "Sửa · " + prefix + "-group", exact: true }).click();
    await expect(dialog.locator('[data-lookup-editing="true"]')).toBeVisible();
    await dialog.getByLabel("Tên danh mục", { exact: true }).fill(prefix + "-edited");
    await dialog.getByRole("button", { name: "Lưu · " + prefix + "-group", exact: true }).click();
    await expect(
      dialog.getByRole("button", { name: "Sửa · " + prefix + "-edited", exact: true }),
    ).toBeVisible();
    await dialog.getByRole("button", { name: "Đóng", exact: true }).first().click();

    await page
      .getByRole("button", { name: "Quản lý · Phương thức thanh toán", exact: true })
      .click();
    await expect(dialog.getByRole("button", { name: "Tiền mặt", exact: true })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Chuyển khoản", exact: true })).toBeVisible();
    await dialog.getByRole("button", { name: "Tiền mặt", exact: true }).click();
    await choose(page, "Chu kỳ thanh toán", "Hàng tuần");
    await expect(
      page.getByRole("combobox", { name: "Ngày gia hạn cố định trong tháng", exact: true }),
    ).toHaveCount(0);

    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(() => window.scrollTo(0, 0));
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await page.screenshot({ path: `.playwright-cli/subscription-${width}.png`, fullPage: true });
    }
    await expect(page.getByLabel("Tên dịch vụ", { exact: true })).toHaveValue(prefix);
    await page.evaluate(() => {
      const state = window as typeof window & { subscriptionSuccessCount: number };
      state.subscriptionSuccessCount = 0;
      const seen = new WeakSet<Element>(document.querySelectorAll("[data-sonner-toast]"));
      new MutationObserver(() => {
        document.querySelectorAll('[data-sonner-toast][data-type="success"]').forEach((node) => {
          if (!seen.has(node)) {
            seen.add(node);
            state.subscriptionSuccessCount += 1;
          }
        });
      }).observe(document, { childList: true, subtree: true });
    });
    const create = page.waitForResponse(
      (r) => /\/workspace\/subscriptions$/.test(r.url()) && r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Lưu", exact: true }).click();
    expect((await create).status()).toBe(201);
    await expect(page).toHaveURL(/\/dich-vu\/[a-f0-9-]+$/, { timeout: 30000 });
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as typeof window & { subscriptionSuccessCount: number })
              .subscriptionSuccessCount,
        ),
      )
      .toBe(1);
    await page.getByRole("button", { name: "Sửa", exact: true }).click();
    await page.getByLabel("Tên dịch vụ", { exact: true }).fill(prefix + "-updated");
    const update = page.waitForResponse(
      (r) =>
        /\/workspace\/subscriptions\/[a-f0-9-]+$/.test(r.url()) && r.request().method() === "PATCH",
    );
    await page.getByRole("button", { name: "Lưu", exact: true }).click();
    expect((await update).status()).toBe(200);
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as typeof window & { subscriptionSuccessCount: number })
              .subscriptionSuccessCount,
        ),
      )
      .toBe(2);
    expect(failures).toEqual([]);
  } finally {
    const csrf = (await page.context().cookies()).find((c) => c.name === "csrftoken")?.value;
    for (const url of cleanup.sort(
      (a, b) => Number(b.includes("/subscriptions/")) - Number(a.includes("/subscriptions/")),
    )) {
      const response = await page.context().request.delete(url, {
        headers: { Origin: new URL(page.url()).origin, ...(csrf ? { "X-CSRFToken": csrf } : {}) },
      });
      expect([204, 404]).toContain(response.status());
    }
  }
});
