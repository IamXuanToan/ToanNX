import { expect, test, type Page } from "@playwright/test";

import { E2E_ADMIN, loginViaUi } from "./helpers";

const createPath = "/vi/ca-nhan/nhac-viec/tao-moi";
const listPath = "/vi/ca-nhan/nhac-viec";
const prefix = `E2E-reminder-${Date.now()}`;
const cleanupTargets = new Set<string>();

/** Chọn bằng tên truy cập, giữ tương tác thực của common search select. */
async function choose(page: Page, field: string, option: string) {
  await page.getByRole("combobox", { name: field, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  cleanupTargets.clear();
  page.on("response", async (response) => {
    if (
      response.request().method() !== "POST" ||
      response.status() !== 201 ||
      !/\/workspace\/(reminders|reminder-topics)$/.test(response.url())
    )
      return;
    const entry = (await response.json()).data;
    if ((entry.title ?? entry.name ?? "").startsWith(prefix))
      cleanupTargets.add(`${response.url()}/${entry.id}`);
  });
  await page.addInitScript(() => {
    const observed = new WeakSet<Element>();
    const toasts: string[] = [];
    Object.assign(window, { reminderTestToasts: toasts });
    new MutationObserver(() => {
      document.querySelectorAll('[data-sonner-toast][data-type="success"]').forEach((element) => {
        if (!observed.has(element)) {
          observed.add(element);
          toasts.push(element.textContent ?? "");
        }
      });
    }).observe(document, { childList: true, subtree: true });
  });
});

test.afterEach(async ({ page }) => {
  for (const url of cleanupTargets) {
    const csrf = (await page.context().cookies(url)).find(
      (cookie) => cookie.name === "csrftoken",
    )?.value;
    await page.context().request.delete(url, {
      headers: { Origin: new URL(page.url()).origin, ...(csrf ? { "X-CSRFToken": csrf } : {}) },
    });
  }
});

test("13 mốc nhắc bị chặn tại form trước khi gửi API", async ({ page }) => {
  await page.goto(createPath);
  await expect(
    page
      .getByLabel("Tiêu đề việc", { exact: true })
      .or(page.getByLabel("Email hoặc tên đăng nhập", { exact: true })),
  ).toBeVisible();
  if (page.url().includes("dang-nhap")) {
    await loginViaUi(page);
    await page.goto(createPath);
  }
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && /\/workspace\/reminders$/.test(request.url()))
      requests.push(request.url());
  });
  await page.getByLabel("Tiêu đề việc", { exact: true }).fill(`${prefix}-limit`);
  for (let day = 1; day <= 13; day++) {
    await page.getByLabel("Thông báo trước (ngày)", { exact: true }).fill(String(day));
    await page.getByLabel("Thông báo trước (ngày)", { exact: true }).press("Enter");
  }
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(
    page.getByText("Chọn tối đa 12 mốc ngày nhắc trước.", { exact: true }),
  ).toBeVisible();
  expect(requests).toEqual([]);
});

test("CRUD nhắc việc, lịch âm và mỗi thao tác một toast", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("response", (response) => {
    if (response.status() >= 500) errors.push(`${response.status()} ${response.url()}`);
  });
  await page.goto(createPath);
  await expect(
    page
      .getByLabel("Tiêu đề việc", { exact: true })
      .or(page.getByLabel("Email hoặc tên đăng nhập", { exact: true })),
  ).toBeVisible();
  if (page.url().includes("dang-nhap")) {
    await loginViaUi(page, E2E_ADMIN);
    await page.goto(createPath);
  }
  await page.getByLabel("Tiêu đề việc", { exact: true }).waitFor();
  // Nhập liệu sai không được gửi request hoặc báo thành công.
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByLabel("Tiêu đề việc", { exact: true })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(page.locator('[data-sonner-toast][data-type="success"]')).toHaveCount(0);

  await page.getByLabel("Tiêu đề việc", { exact: true }).fill(`${prefix}-solar`);
  await page.getByLabel("Nhắc trước (phút)", { exact: true }).fill("0");
  const days = page.getByLabel("Thông báo trước (ngày)", { exact: true });
  await days.fill("3");
  await days.press("Enter");
  await days.fill("6,");
  await days.fill("3");
  await days.press("Enter");
  // Chọn ngày tương lai bằng phím lịch để tránh tạo việc đến hạn ngay trong dev.
  await page.getByRole("combobox", { name: "Ngày & giờ đến hạn", exact: true }).click();
  const calendar = page.locator('[data-slot="popover-content"][data-state="open"]');
  await calendar
    .getByRole("gridcell")
    .filter({ has: page.locator('[data-selected-single="true"]') })
    .getByRole("button")
    .press("ArrowRight");
  await page.keyboard.press("Enter");
  const createdResponse = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" && /\/workspace\/reminders$/.test(response.url()),
  );
  await page.getByRole("button", { name: "Lưu", exact: true }).dblclick();
  const created = await createdResponse;
  expect(created.status()).toBe(201);
  const record = (await created.json()).data;
  expect(record.notify_minutes_before).toBe(0);
  expect(record.reminder_days_before).toEqual([6, 3]);
  await expect(page).toHaveURL(new RegExp(`${record.id}$`));
  await expect
    .poll(() => page.evaluate(() => (Reflect.get(window, "reminderTestToasts") as string[]).length))
    .toBe(1);
  await expect(page.getByLabel("Tiêu đề việc", { exact: true })).toBeDisabled();

  // Sửa thực tế và giữ mốc nhắc trước qua F5.
  await page.goto(`${listPath}/${record.id}?mode=edit`);
  await page.getByLabel("Tiêu đề việc", { exact: true }).fill(`${prefix}-updated`);
  const updatedResponse = page.waitForResponse(
    (response) => response.request().method() === "PATCH" && response.url().endsWith(record.id),
  );
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  expect((await updatedResponse).status()).toBe(200);
  await expect
    .poll(() => page.evaluate(() => (Reflect.get(window, "reminderTestToasts") as string[]).length))
    .toBe(1);
  await page.reload();
  await expect(page.getByLabel("Tiêu đề việc", { exact: true })).toHaveValue(`${prefix}-updated`);
  await expect(page.getByRole("button", { name: "Bỏ 6 ngày", exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "Lịch sử thay đổi", exact: true }).click();
  await expect(page).toHaveURL(/tab=history/);
  await expect(page.getByRole("link", { name: "Quay lại", exact: true }).first()).toBeVisible();

  // Lọc danh sách, hoàn thành rồi xóa đúng dữ liệu do test tạo.
  await page.goto(`${listPath}?search=${prefix}`);
  const row = page.getByRole("row").filter({ hasText: `${prefix}-updated` });
  await expect(row).toHaveCount(1);
  const completeResponse = page.waitForResponse(
    (response) => response.request().method() === "PATCH" && response.url().endsWith(record.id),
  );
  await row.getByRole("switch").click();
  expect((await completeResponse).status()).toBe(200);
  await expect
    .poll(() => page.evaluate(() => (Reflect.get(window, "reminderTestToasts") as string[]).length))
    .toBe(1);
  await expect(row.getByRole("switch")).toBeChecked();
  await row.getByRole("button", { name: "Xoá", exact: true }).click();
  const deletedResponse = page.waitForResponse(
    (response) => response.request().method() === "DELETE" && response.url().endsWith(record.id),
  );
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: /Xo[áa]/, exact: false })
    .click();
  expect((await deletedResponse).status()).toBe(204);
  await expect
    .poll(() => page.evaluate(() => (Reflect.get(window, "reminderTestToasts") as string[]).length))
    .toBe(2);
  await expect(row).toHaveCount(0);

  // Lặp âm lịch chỉ yêu cầu ngày; form không gửi thiếu tháng/năm đã quy đổi.
  await page.goto(createPath);
  await expect(
    page
      .getByLabel("Tiêu đề việc", { exact: true })
      .or(page.getByLabel("Email hoặc tên đăng nhập", { exact: true })),
  ).toBeVisible();
  await page.getByLabel("Tiêu đề việc", { exact: true }).fill(`${prefix}-lunar`);
  await choose(page, "Loại lịch", "Âm lịch Việt Nam (UTC+7)");
  await choose(page, "Lặp lại", "Hàng tháng");
  await expect(page.getByRole("combobox", { name: "Tháng âm", exact: true })).toHaveCount(0);
  await expect(page.getByRole("combobox", { name: "Năm âm", exact: true })).toHaveCount(0);
  await choose(page, "Ngày âm", "15");
  await expect(page.getByText(/Kỳ nhắc đầu tiên/)).toBeVisible();
  await choose(page, "Lặp lại", "Hàng năm");
  await expect(page.getByRole("combobox", { name: "Tháng âm", exact: true })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Năm âm", exact: true })).toHaveCount(0);
  await choose(page, "Lặp lại", "Không lặp");
  await choose(page, "Tháng âm", "Tháng 1");
  await page.getByRole("combobox", { name: "Năm âm", exact: true }).click();
  const popup = page.locator('[data-slot="popover-content"][data-state="open"]');
  await popup.getByPlaceholder("Tìm…", { exact: true }).fill("2027");
  await popup.getByRole("option", { name: "2027", exact: true }).click();
  await expect(page.getByText(/Ngày dương tương ứng/)).toBeVisible();
  const lunarResponse = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" && /\/workspace\/reminders$/.test(response.url()),
  );
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  const lunarCreated = await lunarResponse;
  expect(lunarCreated.status()).toBe(201);
  const lunar = (await lunarCreated.json()).data;
  expect(lunar.calendar_type).toBe("LUNAR");
  expect(lunar.lunar_day).toBe(15);
  expect(lunar.lunar_year).toBe(2027);
  await page.goto(`${listPath}?search=${prefix}-lunar`);
  const lunarRow = page.getByRole("row").filter({ hasText: `${prefix}-lunar` });
  await lunarRow.getByRole("button", { name: "Xoá", exact: true }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: /Xo[áa]/ })
    .click();
  await expect(lunarRow).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("CRUD chủ đề tại dòng giữ form cha và chỉ phát một toast mỗi lần lưu", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("response", (response) => {
    if (response.status() >= 500) errors.push(`${response.status()} ${response.url()}`);
  });
  await page.goto(createPath);
  if (page.url().includes("dang-nhap")) {
    await loginViaUi(page);
    await page.goto(createPath);
  }
  await page.getByLabel("Tiêu đề việc", { exact: true }).fill("Form cha chưa lưu");
  await page.getByRole("button", { name: "Quản lý · Chủ đề", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const name = `${prefix}-topic`;
  await dialog.getByLabel("Tên chủ đề", { exact: true }).fill(name);
  const created = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" && response.url().endsWith("reminder-topics"),
  );
  await dialog.getByRole("button", { name: "Thêm chủ đề", exact: true }).click();
  expect((await created).status()).toBe(201);
  await expect
    .poll(() => page.evaluate(() => (Reflect.get(window, "reminderTestToasts") as string[]).length))
    .toBe(1);
  await expect(dialog.getByRole("button", { name: `Sửa · ${name}`, exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: `Sửa · ${name}`, exact: true }).click();
  const row = dialog.locator('[data-lookup-editing="true"]');
  await row.getByLabel("Tên chủ đề", { exact: true }).fill(`${name}-cancel`);
  await row.getByRole("button", { name: `Hủy · ${name}`, exact: true }).click();
  await dialog.getByRole("button", { name: `Sửa · ${name}`, exact: true }).click();
  await row.getByLabel("Tên chủ đề", { exact: true }).fill(`${name}-updated`);
  const updated = page.waitForResponse(
    (response) =>
      response.request().method() === "PATCH" && response.url().includes("reminder-topics/"),
  );
  await row.getByRole("button", { name: `Lưu · ${name}`, exact: true }).click();
  expect((await updated).status()).toBe(200);
  await expect
    .poll(() => page.evaluate(() => (Reflect.get(window, "reminderTestToasts") as string[]).length))
    .toBe(2);
  await dialog.getByRole("button", { name: `Xóa · ${name}-updated`, exact: true }).click();
  const deleted = page.waitForResponse(
    (response) =>
      response.request().method() === "DELETE" && response.url().includes("reminder-topics/"),
  );
  await page.getByRole("alertdialog").getByRole("button", { name: "Xóa", exact: true }).click();
  expect((await deleted).status()).toBe(204);
  await expect
    .poll(() => page.evaluate(() => (Reflect.get(window, "reminderTestToasts") as string[]).length))
    .toBe(3);
  await expect(dialog.getByText(`${name}-updated`, { exact: true })).toHaveCount(0);
  await dialog.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(page.getByLabel("Tiêu đề việc", { exact: true })).toHaveValue("Form cha chưa lưu");
  expect(errors).toEqual([]);
});
