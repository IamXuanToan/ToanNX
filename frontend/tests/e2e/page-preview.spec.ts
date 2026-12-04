import { expect, test, type FrameLocator, type Page } from "@playwright/test";
import { makeAffiliate } from "./fixtures/affiliate";
import { PAGE_PREVIEW_DEVICES } from "../../src/modules/utilities/constants/page-preview";

test.use({ locale: "vi-VN" });

/**
 * Mở trình biên tập bằng API giả lập để kiểm riêng iframe và nháp.
 * @param page - Trang Playwright.
 * @param baseURL - Origin frontend local.
 * @param options - Loại trang, theme và các trạng thái lưu/chia sẻ/tải cần giả lập.
 * @returns Bản ghi mẫu, frame xem trước và các yêu cầu ghi đã ghi nhận.
 */
async function setup(
  page: Page,
  baseURL: string,
  options: {
    pageType?: string;
    mode?: string;
    waitForPreview?: boolean;
    shareButton?: boolean;
    saved?: boolean;
  } = {},
) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  const record = makeAffiliate({ showShareButton: options.shareButton ?? false });
  if (options.saved === false) record.publicUrl = "";
  record.avatarUrl = "";
  record.theme.mode = options.mode ?? "light";
  record.pageType = options.pageType ?? record.pageType;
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
  await page.context().addCookies([{ name: "session_hint", value: "1", url: baseURL }]);
  await page.context().route("**/api/v1/**", (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() !== "GET") writes.push(`${request.method()} ${path}`);
    const data = path.endsWith("/system/auth/me")
      ? { user, roles: [], permissions: [] }
      : path.endsWith(`/utilities/pages/${record.id}`) ||
          path.endsWith("/utilities/pages/public/p/affiliate-qa")
        ? record
        : path.endsWith("/utilities/page-paths")
          ? [record.path]
          : [];
    return route.fulfill({ json: { success: true, data } });
  });
  await page.goto(`/vi/ca-nhan/trang/${record.id}?mode=edit`);
  const frame = page.frameLocator("[data-page-preview-iframe]");
  try {
    if (options.waitForPreview !== false)
      await expect(frame.getByRole("heading", { name: record.title, exact: true })).toBeVisible();
  } catch (error) {
    await test.info().attach("preview-debug", {
      body: JSON.stringify({ errors, frames: page.frames().map((frame) => frame.url()) }),
      contentType: "application/json",
    });
    throw error;
  }
  return { record, frame, writes };
}

test("chỉ route nội bộ cho phép nhúng cùng origin và mở trực tiếp không tải bản ghi", async ({
  page,
  baseURL,
}) => {
  const apiRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/")) apiRequests.push(request.url());
  });
  const response = await page.goto("/vi/demo/page-preview");
  expect(response!.headers()["x-frame-options"]).toBe("SAMEORIGIN");
  expect(response!.headers()["content-security-policy"]).toContain("frame-ancestors 'self'");
  expect(response!.headers()["x-robots-tag"]).toContain("noindex");
  await expect(page.locator("main")).toHaveCount(0);
  expect(apiRequests).toEqual([]);
  const normal = await page.request.get(`${baseURL}/vi`);
  expect(normal.headers()["x-frame-options"]).toBe("DENY");
  expect(normal.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
});

test("chế độ hệ thống trong xem trước cập nhật theo màu trình duyệt", async ({ page, baseURL }) => {
  await page.emulateMedia({ colorScheme: "light" });
  const { frame } = await setup(page, baseURL!, { mode: "system" });
  const main = frame.locator("main").first();
  const initial = await main.evaluate((el) => getComputedStyle(el).backgroundColor);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect
    .poll(() => main.evaluate((el) => getComputedStyle(el).backgroundColor))
    .not.toBe(initial);
});

test("lỗi tải có thể thử lại và nhận đúng nháp hiện tại", async ({ page, baseURL }) => {
  await page.route("**/vi/demo/page-preview", (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html><html><body></body></html>" }),
  );
  const { record, writes } = await setup(page, baseURL!, { waitForPreview: false });
  await expect(page.locator("[data-page-preview-canvas]").getByRole("alert")).toContainText(
    "Không tải được xem trước",
    {
      timeout: 20000,
    },
  );
  await page.unroute("**/vi/demo/page-preview");
  await page.getByRole("button", { name: "Tải lại xem trước", exact: true }).click();
  await expect(
    page
      .frameLocator("[data-page-preview-iframe]")
      .getByRole("heading", { name: record.title, exact: true }),
  ).toBeVisible();
  expect(writes).toEqual([]);
});

test("chia sẻ chỉ dùng trang đã lưu, không chia sẻ URL nội bộ của iframe", async ({
  page,
  baseURL,
}) => {
  const { record, frame, writes } = await setup(page, baseURL!, {
    shareButton: true,
    saved: false,
  });
  await expect(frame.getByRole("button", { name: "Chia sẻ trang", exact: true })).toBeDisabled();
  record.publicUrl = "/p/affiliate-qa";
  await page.reload();
  await expect(frame.getByRole("button", { name: "Chia sẻ trang", exact: true })).toBeEnabled();
  await expect(page.getByRole("link", { name: "Mở trang đã lưu", exact: true })).toHaveAttribute(
    "href",
    /\/p\/affiliate-qa$/,
  );
  expect(writes).toEqual([]);
});

for (const pageType of ["BIO", "PORTFOLIO", "DONATION", "LEGACY_PAGE"]) {
  test(`xem trước ${pageType} ở chế độ tối không lỗi hoặc tràn viewport`, async ({
    page,
    baseURL,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const { frame, writes } = await setup(page, baseURL!, { pageType, mode: "dark" });
    await page.getByRole("button", { name: "Điện thoại", exact: true }).click();
    await expect(frame.locator("main[data-page-theme]")).toHaveAttribute("data-page-theme", "dark");
    expect(
      await frame
        .locator("body")
        .evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBe(true);
    expect(errors).toEqual([]);
    expect(writes).toEqual([]);
    await page.screenshot({
      path: `test-results/page-preview-${pageType.toLowerCase()}-dark.png`,
      fullPage: true,
    });
  });
}

/**
 * Đo bố cục renderer trên iframe hoặc trang độc lập.
 * @param surface - Frame/trang cần đối chiếu.
 * @returns Các số đo bố cục dùng cho kiểm tra tương đương viewport.
 */
async function metrics(surface: FrameLocator | Page) {
  return surface.locator("main[data-page-theme]").evaluate((el) => {
    const card = el.querySelector("[data-page-product]")!;
    const media = card.querySelector("[data-page-product-media]")!;
    const title = card.querySelector("h3")!;
    const footer = el.querySelector("footer");
    const box = (node: Element) => {
      const rect = node.getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    };
    return {
      viewport: { width: innerWidth, height: innerHeight },
      card: box(card),
      media: box(media),
      title: box(title),
      font: getComputedStyle(title).fontSize,
      primary: getComputedStyle(el).getPropertyValue("--primary"),
      footer: footer ? box(footer) : null,
    };
  });
}

test("viewport và bố cục xem trước khớp trình duyệt độc lập ở ba thiết bị", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 1366, height: 1000 });
  const { writes } = await setup(page, baseURL!);
  const standalone = await page.context().newPage();
  const names = { mobile: "Điện thoại", tablet: "Máy tính bảng", desktop: "Máy tính" };
  for (const device of ["mobile", "tablet", "desktop"] as const) {
    await page.getByRole("button", { name: names[device], exact: true }).click();
    const dimensions = PAGE_PREVIEW_DEVICES[device];
    const frame = page.frameLocator("[data-page-preview-iframe]");
    await expect
      .poll(() => frame.locator("body").evaluate(() => innerWidth))
      .toBe(dimensions.width);
    await standalone.setViewportSize(dimensions);
    await standalone.goto("/p/affiliate-qa");
    await expect(standalone.locator("[data-page-product]")).toHaveCount(3);
    await frame.locator("body").evaluate(() => document.fonts.ready);
    await standalone.evaluate(() => document.fonts.ready);
    const embedded = await metrics(frame);
    const actual = await metrics(standalone);
    expect(embedded.viewport).toEqual(dimensions);
    expect(embedded.font).toBe(actual.font);
    expect(embedded.primary).toBe(actual.primary);
    for (const key of ["card", "media", "title"] as const)
      for (const axis of ["x", "y", "width", "height"] as const)
        expect(embedded[key][axis]).toBeCloseTo(actual[key][axis], 0);
    if (embedded.footer && actual.footer) expect(embedded.footer.y).toBeCloseTo(actual.footer.y, 0);
    await page.screenshot({ path: `test-results/page-preview-${device}.png`, fullPage: true });
  }
  expect(writes).toEqual([]);
  await standalone.close();
});

test("nháp cập nhật không tải lại iframe, tìm kiếm độc lập với URL biên tập", async ({
  page,
  baseURL,
}) => {
  const { frame, writes } = await setup(page, baseURL!);
  const editorUrl = page.url();
  await frame.getByPlaceholder("Tìm sản phẩm, website, shop…").fill("chuột");
  await expect(frame.locator("[data-page-product]")).toHaveCount(1);
  expect(page.url()).toBe(editorUrl);
  await page.getByRole("tab", { name: "Cài đặt", exact: true }).click();
  await page
    .getByRole("textbox", { name: /^Tiêu đề/ })
    .first()
    .fill("Tên trang đang chỉnh sửa");
  await expect(
    frame.getByRole("heading", { name: "Tên trang đang chỉnh sửa", exact: true }),
  ).toBeVisible();
  await expect(frame.getByPlaceholder("Tìm sản phẩm, website, shop…")).toHaveValue("chuột");
  await expect(frame.locator("[data-page-product]")).toHaveCount(1);
  expect(writes).toEqual([]);
  await page.getByRole("button", { name: "Phóng to xem trước", exact: true }).click();
  const expanded = page.getByRole("dialog").frameLocator("[data-page-preview-iframe]");
  await expect(expanded.getByPlaceholder("Tìm sản phẩm, website, shop…")).toHaveValue("chuột");
  await expanded.getByPlaceholder("Tìm sản phẩm, website, shop…").fill("bàn phím");
  await expect(expanded.locator("[data-page-product]")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(frame.getByPlaceholder("Tìm sản phẩm, website, shop…")).toHaveValue("bàn phím");
});

test("phóng to giữ kích thước thiết bị, khung hẹp thu phóng và đóng trả focus", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await setup(page, baseURL!);
  await page.getByRole("button", { name: "Điện thoại", exact: true }).click();
  const maximize = page.getByRole("button", { name: "Phóng to xem trước", exact: true });
  await maximize.click();
  const dialog = page.getByRole("dialog");
  const frame = dialog.frameLocator("[data-page-preview-iframe]");
  await expect.poll(() => frame.locator("body").evaluate(() => innerWidth)).toBe(390);
  await expect.poll(() => frame.locator("body").evaluate(() => innerHeight)).toBe(844);
  await dialog.getByRole("button", { name: "Máy tính bảng", exact: true }).click();
  await expect.poll(() => frame.locator("body").evaluate(() => innerWidth)).toBe(768);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.screenshot({ path: "test-results/page-preview-expanded-mobile.png" });
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(maximize).toBeFocused();
});
