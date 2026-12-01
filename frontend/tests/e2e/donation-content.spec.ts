import { expect, test, type Page } from "@playwright/test";

import type { DonationContentConfig } from "../../src/modules/utilities/types/page.types";
import messages from "../../src/modules/utilities/messages/vi.json";
import { makePortfolio } from "./fixtures/portfolio";

/**
 * Cấp dữ liệu Donate giả ở ranh giới HTTP, giữ toàn bộ form và renderer thật.
 * @param page - Trình duyệt kiểm thử.
 * @param baseURL - Origin frontend local.
 * @returns Cấu hình đã lưu và danh sách lỗi JavaScript.
 */
async function setupDonation(page: Page, baseURL: string) {
  const record = {
    ...makePortfolio(),
    title: "Donate tùy chỉnh",
    slug: "donate",
    pageType: "DONATION",
    contentConfig: {
      creator: { name: "", message: "Lời ngỏ riêng", thankYouMessage: "Cảm ơn từ chủ trang" },
      transferNotePrefix: "Cafe",
      defaultTransferNote: "Chuc vui",
      textOverrides: { transferNoteLabel: "Lời nhắn của bạn", scanToPay: "Quét để đồng hành" },
      qrCodes: [
        {
          id: "qa-qr",
          type: "BANK_TRANSFER",
          title: "Tài khoản kiểm thử",
          bankBin: "970422",
          bankName: "Bank",
          accountNumber: "123456789",
          accountHolder: "QA",
          isDefault: true,
        },
      ],
    } as DonationContentConfig,
  };
  const user = {
    ...record.owner,
    isSuperuser: true,
    isStaff: true,
    isActive: true,
    isVerified: true,
  };
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.context().addCookies([{ name: "session_hint", value: "1", url: baseURL }]);
  await page.route("https://img.vietqr.io/**", (route) =>
    route.fulfill({ path: "./public/brand/logo.png" }),
  );
  await page.route("**/api/v1/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/utilities/pages") && route.request().method() === "POST") {
      const input = route.request().postDataJSON();
      record.title = input.title;
      record.contentConfig = input.content_config;
      return route.fulfill({ status: 201, json: { success: true, data: record } });
    }
    const data = path.endsWith("/system/auth/me")
      ? { user, roles: [], permissions: [] }
      : path.endsWith(`/utilities/pages/${record.id}`) ||
          path.endsWith("/utilities/pages/public/p/donate")
        ? record
        : path.endsWith("/utilities/page-paths")
          ? [record.path]
          : [];
    return route.fulfill({ json: { success: true, data } });
  });
  return { record, errors };
}

test("tạo Donate với cấu hình riêng rồi tiếp tục sửa không mất nội dung", async ({
  page,
  baseURL,
}) => {
  const { record, errors } = await setupDonation(page, baseURL!);
  await page.goto("/vi/ca-nhan/trang");
  await page.getByRole("button", { name: "Tạo trang", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /Ủng hộ \/ Quyên góp/ }).click();
  await dialog.getByLabel("Tiêu đề trang", { exact: false }).fill("Quỹ của tôi");
  await dialog.getByLabel("Lời ngỏ ủng hộ").fill("Lời ngỏ khi tạo");
  await dialog.getByLabel("Tiền tố nội dung chuyển khoản").fill("");
  await dialog.getByLabel("Lời nhắn chuyển khoản mặc định").fill("Cam on");
  await dialog.getByRole("button", { name: "Tùy chỉnh các đoạn chữ trên trang" }).click();
  await dialog
    .getByPlaceholder(messages.customPages.donation.transferNoteLabel, { exact: true })
    .fill("Lời nhắn riêng");
  await page.screenshot({ path: test.info().outputPath("donation-create.png"), fullPage: true });
  await dialog.getByRole("button", { name: "Bắt đầu chỉnh sửa" }).click();
  await expect(page).toHaveURL(/mode=edit/);
  expect(record.contentConfig.transferNotePrefix).toBe("");
  expect(record.contentConfig.defaultTransferNote).toBe("Cam on");
  await page.goto(`/vi/ca-nhan/trang/${record.id}?mode=edit&tab=donation`);
  await expect(page.getByLabel("Tiền tố nội dung chuyển khoản")).toHaveValue("");
  await expect(page.getByLabel("Lời ngỏ ủng hộ")).toHaveValue("Lời ngỏ khi tạo");
  await page.getByLabel("Lời nhắn chuyển khoản mặc định").fill("Thay doi");
  await expect(page.getByLabel("Tiền tố nội dung chuyển khoản")).toHaveValue("");
  expect(errors).toEqual([]);
});

test("trang công khai dùng chữ và tiền tố riêng trên desktop và mobile", async ({
  page,
  baseURL,
}) => {
  const { errors } = await setupDonation(page, baseURL!);
  await page.goto("/p/donate");
  await expect(page.getByText("Lời ngỏ riêng", { exact: true })).toBeVisible();
  await expect(page.getByText("Cafe Chuc vui", { exact: true })).toBeVisible();
  await expect(page.getByText("Lời nhắn của bạn", { exact: true })).toBeVisible();
  await expect(page.getByText("Quét để đồng hành", { exact: true })).toBeVisible();
  await expect(page.getByText("Cảm ơn từ chủ trang", { exact: true })).toBeVisible();
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.screenshot({
      path: test.info().outputPath(`donation-${width}.png`),
      fullPage: true,
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
  await page
    .getByPlaceholder(messages.customPages.donation.transferNotePlaceholder)
    .fill("Loi rieng");
  await expect(page.getByText("Cafe Loi rieng", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});
