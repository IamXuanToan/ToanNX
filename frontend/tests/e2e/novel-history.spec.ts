import { expect, type APIRequestContext, test } from "@playwright/test";

import { loginViaUi } from "./helpers";

/**
 * Tạo fixture hoặc dọn bản ghi của đúng ca kiểm thử bằng API có CSRF.
 * @param request - Phiên HTTP của quản trị viên E2E.
 * @param method - Tạo hoặc xóa fixture.
 * @param path - Endpoint của bản ghi.
 * @param data - Payload tạo mới khi cần.
 * @returns Response để caller kiểm status và envelope.
 */
async function mutate(
  request: APIRequestContext,
  method: "post" | "delete",
  path: string,
  data?: Record<string, unknown>,
) {
  const csrf = await request.get("/api/v1/system/auth/csrf");
  const token = (await csrf.json()).data.csrf_token as string;
  return request[method](path, { data, headers: { "X-CSRFToken": token } });
}

for (const resource of [
  { api: "authors", segment: "tac-gia", field: "name" },
  { api: "genres", segment: "the-loai", field: "name" },
  { api: "tags", segment: "the", field: "name" },
  { api: "chapters", segment: "chuong-truyen", field: "title" },
  { api: "novels", segment: "tac-pham", field: "title" },
] as const) {
  test(`${resource.api}: tạo/sửa thật, lịch sử giữ qua F5 và xóa bản ghi kiểm thử`, async ({
    page,
  }) => {
    await loginViaUi(page);
    const name = `UI history ${resource.api} ${Date.now()}`;
    const changedName = `${name} đã sửa`;
    const listUrl = `/vi/quan-tri/truyen/${resource.segment}`;
    const endpoint = `/api/v1/novel/${resource.api}`;
    let id: string | undefined;
    let novelId: string | undefined;
    try {
      let novelTitle: string | undefined;
      if (resource.api === "chapters") {
        novelTitle = `UI novel ${Date.now()}`;
        const created = await mutate(page.request, "post", "/api/v1/novel/novels", {
          title: novelTitle,
          slug: `ui-history-${Date.now()}`,
          is_published: true,
        });
        expect(created.status(), await created.text()).toBe(201);
        novelId = (await created.json()).data.id as string;
      }
      await page.goto(`${listUrl}/them-moi`);
      const field = page.locator(`main input[name="${resource.field}"]`);
      await field.fill(name);
      if (resource.api === "novels") {
        await page.getByRole("switch", { name: "Trạng thái phát hành", exact: true }).click();
        await page
          .getByLabel("Đường dẫn (Slug)", { exact: true })
          .fill(`ui-novel-history-${Date.now()}`);
      }
      if (novelTitle) {
        await page.getByRole("combobox").first().click();
        await page.getByRole("option", { name: novelTitle, exact: true }).click();
        await page.locator('main textarea[name="content"]').fill("Nội dung chương kiểm thử UI.");
        await page.getByRole("switch", { name: "Xuất bản ngay", exact: true }).click();
      }
      const creating = page.waitForResponse(
        (response) =>
          response.request().method() === "POST" && new URL(response.url()).pathname === endpoint,
      );
      await page.getByRole("button", { name: "Tạo", exact: true }).click();
      const created = await creating;
      expect(created.status(), await created.text()).toBe(201);
      id = (await created.json()).data.id as string;
      if (resource.api === "chapters" || resource.api === "novels") {
        expect((await (await page.request.get(`${endpoint}/${id}`)).json()).data.is_published).toBe(
          false,
        );
      }
      await expect(page).toHaveURL(listUrl, { timeout: 30_000 });
      await page
        .getByRole("row")
        .filter({ hasText: name })
        .getByRole("button", { name: "Xem", exact: true })
        .click();
      await expect(page).toHaveURL(new RegExp(`${listUrl}/${id}$`), { timeout: 30_000 });
      await expect(field).toBeDisabled();
      await page.getByRole("button", { name: "Sửa", exact: true }).click();
      await field.fill(changedName);
      await page.getByRole("button", { name: "Lưu", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1 })).toContainText(changedName);
      if (resource.api === "chapters" || resource.api === "novels") {
        expect((await (await page.request.get(`${endpoint}/${id}`)).json()).data.is_published).toBe(
          false,
        );
      }
      await page.getByRole("tab", { name: "Lịch sử thay đổi", exact: true }).click();
      await expect(page).toHaveURL(/[?&]tab=history/);
      await expect(page.getByRole("link", { name: "Quay lại", exact: true })).toBeVisible();
      await expect(page.getByText(changedName, { exact: true }).last()).toBeVisible();
      await page.reload();
      await expect(
        page.getByRole("tab", { name: "Lịch sử thay đổi", exact: true }),
      ).toHaveAttribute("aria-selected", "true");
      await expect(page.getByText(changedName, { exact: true }).last()).toBeVisible();
      const history = await page.request.get(`${endpoint}/${id}/history`);
      expect(history.status()).toBe(200);
      expect((await history.json()).data).toHaveLength(2);
      await page.screenshot({
        path: test.info().outputPath("history-after-reload.png"),
        caret: "initial",
      });
      await page.getByRole("link", { name: "Quay lại", exact: true }).click();
      const search = page.getByRole("searchbox").first();
      await search.fill(`"${changedName}"`);
      await search.press("Enter");
      const row = page.getByRole("row").filter({ hasText: changedName });
      await row.getByRole("button", { name: "Xoá", exact: true }).click();
      await page.getByTestId("confirm-dialog-confirm").click();
      await expect(row).toHaveCount(0);
      expect((await page.request.get(`${endpoint}/${id}`)).status()).toBe(404);
      id = undefined;
    } finally {
      if (id) await mutate(page.request, "delete", `${endpoint}/${id}`);
      if (novelId) await mutate(page.request, "delete", `/api/v1/novel/novels/${novelId}`);
    }
  });
}
