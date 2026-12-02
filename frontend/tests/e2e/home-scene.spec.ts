import { expect, test } from "@playwright/test";
import {
  buildWeatherQuerySignature,
  WEATHER_CACHE_STORAGE_KEY,
} from "../../src/modules/home/constants/weather-config";

// Máy kiểm dùng chung nhiều dự án; chờ bootstrap riêng, các assertion hành vi vẫn giữ nguyên.
test.setTimeout(90_000);
test.use({ navigationTimeout: 60_000 });

test.beforeEach(async ({ page }) => {
  // Nạp cache public hợp lệ để bootstrap không gọi nguồn thật và không tắt HTTP cache của script.
  await page.addInitScript(
    ({ key, signature }) => {
      localStorage.setItem(
        key,
        JSON.stringify({
          state: {
            cache: {
              danang: {
                timestamp: Date.now(),
                queryKey: signature,
                data: {
                  temperature: 23,
                  feelsLike: 25,
                  humidity: 70,
                  isDay: true,
                  precipitation: 0,
                  weatherCode: 3,
                  cloudCover: 50,
                  surfacePressure: 1012,
                  windSpeed: 8,
                  windGusts: 14,
                  visibility: 10000,
                  conditionKey: "cloudy",
                  sunrise: "05:55",
                  sunset: "17:12",
                  moonPhase: 0.25,
                },
              },
            },
          },
          version: 0,
        }),
      );
      const clear = CanvasRenderingContext2D.prototype.clearRect;
      CanvasRenderingContext2D.prototype.clearRect = function (...args: Parameters<typeof clear>) {
        this.canvas.dataset.draws = String(Number(this.canvas.dataset.draws ?? 0) + 1);
        return clear.apply(this, args);
      };
    },
    { key: WEATHER_CACHE_STORAGE_KEY, signature: buildWeatherQuerySignature("danang") },
  );
});

test("cảnh trở lại sau breakpoint, pause và reduced motion dừng vẽ", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/vi", { waitUntil: "commit" });
  await expect(page.locator("[data-home-scene] canvas")).toHaveCount(0);
  await page.setViewportSize({ width: 1440, height: 900 });
  const canvas = page.locator("[data-home-scene] canvas");
  await expect
    .poll(() =>
      canvas.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
      }),
    )
    .toEqual({ x: 0, y: 0, width: 1440, height: 900 });
  await expect.poll(async () => Number(await canvas.getAttribute("data-draws"))).toBeGreaterThan(2);
  await page.getByRole("button", { name: "Tạm dừng cảnh", exact: true }).click();
  // Renderer cho phép một frame phản ánh thao tác pause, sau đó phải đứng yên.
  await page.waitForTimeout(200);
  const paused = await canvas.getAttribute("data-draws");
  await page.waitForTimeout(350);
  expect(await canvas.getAttribute("data-draws")).toBe(paused);
  await page.getByRole("button", { name: "Tiếp tục cảnh", exact: true }).click();
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-draws")), { timeout: 30_000 })
    .toBeGreaterThan(Number(paused));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForTimeout(200);
  const reduced = await canvas.getAttribute("data-draws");
  await page.waitForTimeout(350);
  expect(await canvas.getAttribute("data-draws")).toBe(reduced);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(canvas).toHaveCount(0);
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect.poll(async () => Number(await canvas.getAttribute("data-draws"))).toBeGreaterThan(2);
});

test("mô phỏng không sửa quan trắc; lỗi nguồn giữ dữ liệu thật và có nhãn cũ", async ({ page }) => {
  await page.goto("/vi", { waitUntil: "commit" });
  const widget = page.getByRole("region", { name: "Thời tiết thực tế" });
  await expect(widget.getByText("23", { exact: false })).toBeVisible({ timeout: 30_000 });
  await widget.getByRole("button", { name: /Khung cảnh:/ }).click();
  await page
    .locator('[data-slot="popover-content"]')
    .getByRole("button", { name: "Bão", exact: true })
    .click();
  await page.keyboard.press("Escape");
  await expect(widget.getByText(/Mô phỏng: Bão/)).toBeVisible();
  await expect(widget.getByText("Nguồn thời tiết ghi nhận dông bão")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Phát âm thanh", exact: true })).toBeVisible();
  await page.route("https://api.open-meteo.com/**", (route) => route.abort());
  await widget.getByRole("button", { name: "Làm mới dữ liệu", exact: true }).click();
  await expect(widget.getByText("Dữ liệu cũ — chưa cập nhật được")).toBeVisible();
  await expect(widget.getByText("23", { exact: false })).toBeVisible();
});

test("mobile và tiếng Anh có điều khiển đủ nhãn, không tràn ngang", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/en", { waitUntil: "commit" });
  await expect(page.getByRole("button", { name: "Play audio", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Rain", exact: true })).toBeVisible();
  await expect(page.locator("[data-home-scene] canvas")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
