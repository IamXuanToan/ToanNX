import { expect, test, type Locator, type Page } from "@playwright/test";

import { keysToCamel } from "../../src/shares/lib/api/case-conversion";
import { makePortfolio } from "./fixtures/portfolio";
import { loginViaUi } from "./helpers";

test.use({ storageState: { cookies: [], origins: [] } });

/** Dùng form thật và API bản ghi độc lập, không sửa hồ sơ đang công khai. */
async function openEditor(page: Page) {
  await loginViaUi(page);
  const me = await page.request.get(
    `${process.env.E2E_API_URL ?? "http://localhost:8002"}/api/v1/system/auth/me`,
  );
  expect(me.ok()).toBeTruthy();
  let saved = makePortfolio();
  saved.owner = (await me.json()).data.user;
  const writes: Record<string, unknown>[] = [];
  await page.route(`**/api/v1/utilities/pages/${saved.id}`, async (route) => {
    if (route.request().method() === "PATCH") {
      const input = keysToCamel<Record<string, unknown>>(route.request().postDataJSON(), {
        opaqueKeys: ["content", "contentConfig", "styleConfig", "responsiveConfig"],
      });
      writes.push(input);
      const patch = { ...input };
      delete patch.path;
      saved = { ...saved, ...patch };
    }
    await route.fulfill({ json: { success: true, data: saved } });
  });
  await page.goto(`/vi/ca-nhan/trang/${saved.id}?mode=edit`);
  await expect(page.getByRole("tab", { name: "Hồ sơ & Kinh nghiệm" })).toBeVisible();
  return { writes };
}

/** Thử từng lựa chọn bằng thao tác bàn phím/chuột và xác nhận giá trị điều khiển. */
async function checkOptions(page: Page, select: Locator) {
  await select.click();
  const labels = await page.getByRole("option").allTextContents();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("option")).toHaveCount(0);
  expect(labels.length).toBeGreaterThan(0);
  for (const label of labels) {
    await select.click();
    await page.getByRole("option", { name: label.trim(), exact: true }).click();
    await expect(select).toHaveText(label.trim());
    await expect(page.getByRole("option")).toHaveCount(0);
  }
}

test("từng tab giao diện, mọi lựa chọn và lưu/tải lại cấu hình", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const { writes } = await openEditor(page);
  await page.getByRole("tab", { name: "Giao diện", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Bộ màu", exact: true })).toHaveCount(0);
  const designTabs = ["Nền trang", "Đầu trang", "Thẻ & Hiệu ứng", "Chữ & Khung"];
  for (const title of designTabs) {
    await test.step(title, async () => {
      const tab = page.getByRole("tab", { name: title, exact: true });
      await tab.click();
      const panel = page.getByRole("tabpanel", { name: title, exact: true });
      const ids = await panel
        .getByRole("combobox")
        .evaluateAll((elements) => elements.map((el) => el.id));
      for (const id of ids) await checkOptions(page, page.locator(`[id="${id}"]`));
      if (title === "Nền trang") {
        const type = panel.getByRole("combobox", { name: "Loại nền", exact: true });
        await type.click();
        const types = await page.getByRole("option").allTextContents();
        await page.keyboard.press("Escape");
        for (const label of types) {
          await type.click();
          await page.getByRole("option", { name: label.trim(), exact: true }).click();
          const conditionalIds = await panel
            .getByRole("combobox")
            .evaluateAll((elements) => elements.map((el) => el.id));
          for (const id of conditionalIds) {
            if (id !== (await type.getAttribute("id")))
              await checkOptions(page, page.locator(`[id="${id}"]`));
          }
        }
        await panel.getByRole("button", { name: /Bộ màu có sẵn/ }).click();
        const preset = panel.getByRole("button", { name: "Amethyst Luxury", exact: true });
        await preset.click();
        await expect(preset).toHaveAttribute("aria-pressed", "true");
        await panel.getByRole("textbox", { name: "Màu chữ", exact: true }).last().fill("#EEEEEE");
        await expect(preset).toHaveAttribute("aria-pressed", "false");
      }
      if (title === "Đầu trang") {
        for (const checkbox of await panel.getByRole("checkbox").all()) {
          const initial = await checkbox.isChecked();
          await checkbox.click();
          await expect(checkbox).toBeChecked({ checked: !initial });
        }
      }
      await expect(tab).toHaveAttribute("aria-selected", "true");
      expect(new URL(page.url()).searchParams.get("tab")).toBe("design");
    });
  }
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect.poll(() => writes.length).toBe(1);
  expect(writes[0].styleConfig).toMatchObject({
    footerStyle: "hidden",
    blockSpacing: "relaxed",
    containerWidth: "wide",
  });
  await page.reload();
  await expect(page.getByRole("tab", { name: "Chữ & Khung", exact: true })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.getByRole("tab", { name: "Cài đặt", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Tiêu đề", exact: true })).toHaveValue(
    "Portfolio kiểm thử",
  );
  await page.getByRole("tab", { name: "Lịch sử thay đổi", exact: true }).click();
  await expect(page.getByRole("link", { name: "Quay lại", exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("kỹ năng sửa tại dòng, thêm/xóa và giao diện 375px", async ({ page }) => {
  const { writes } = await openEditor(page);
  await page.setViewportSize({ width: 375, height: 900 });
  const skills = page
    .locator('[data-slot="card"]')
    .filter({ has: page.getByText(/Kỹ năng chuyên môn \(\d+\)/) });
  await skills.getByRole("button", { name: "Sửa kỹ năng: React", exact: true }).click();
  const name = skills.getByRole("textbox", { name: "Tên kỹ năng", exact: true }).last();
  await name.fill("");
  await name.press("Enter");
  await expect(skills.getByRole("alert")).toBeVisible();
  await name.fill("Nháp chưa lưu");
  await name.press("Escape");
  await expect(skills.getByText("React", { exact: true })).toBeVisible();
  const handle = skills.locator('button[aria-roledescription="sortable"]').first();
  await handle.focus();
  await handle.press("Space");
  await expect(handle).toHaveAttribute("aria-pressed", "true");
  await handle.press("ArrowDown");
  await expect(page.locator('[id^="DndLiveRegion"]').filter({ hasText: "skill-1" })).toContainText(
    "skill-2",
  );
  await handle.press("ArrowDown");
  await expect(page.locator('[id^="DndLiveRegion"]').filter({ hasText: "skill-1" })).toContainText(
    "skill-3",
  );
  await handle.press("Space");
  await skills.getByRole("textbox", { name: "Tên kỹ năng", exact: true }).fill("Kỹ năng thêm");
  await skills.getByRole("textbox", { name: "Trình độ", exact: true }).fill("Advanced");
  await skills.getByRole("button", { name: "Thêm kỹ năng", exact: true }).click();
  await expect(skills.getByText("Kỹ năng thêm", { exact: true })).toBeVisible();
  await skills.getByRole("button", { name: "Xoá: Django", exact: true }).click();
  await expect(skills.getByText("Django", { exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect.poll(() => writes.length).toBe(1);
  const config = writes[0].contentConfig as { skills: { name: string }[] };
  expect(config.skills[0].name).toBe("PostgreSQL");
  expect(config.skills.map((skill) => skill.name)).toContain("Kỹ năng thêm");
  expect(config.skills.map((skill) => skill.name)).not.toContain("Django");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Sửa kỹ năng: Kỹ năng thêm", exact: true }),
  ).toBeVisible();
});
