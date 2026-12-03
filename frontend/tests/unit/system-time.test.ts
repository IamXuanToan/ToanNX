// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { formatIsoDate } from "@/shares/lib/date-time-input";
import {
  getSyncedNow,
  initializeServerTime,
  ensureServerTimeSynced,
  subscribeServerTime,
} from "@/shares/lib/server-time";
import { getSystemCalendarDate, parseSystemDateTime } from "@/shares/lib/system-date";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it.each([
  ["2026-12-02T16:59:59Z", "2026-12-02"],
  ["2026-12-02T17:00:00Z", "2026-12-03"],
  ["2026-12-31T17:00:00Z", "2027-01-01"],
  ["2028-02-28T17:00:00Z", "2028-02-29"],
])("ngày hệ thống tại %s luôn là %s", (instant, expected) => {
  expect(formatIsoDate(getSystemCalendarDate(new Date(instant)))).toBe(expected);
});

it("datetime nhập theo giờ Việt Nam đổi đúng sang UTC", () => {
  expect(parseSystemDateTime("2026-12-03T01:15")?.toISOString()).toBe("2026-12-02T18:15:00.000Z");
  expect(parseSystemDateTime("không phải ngày")).toBeUndefined();
});

it("đổi đồng hồ thiết bị không đổi thời gian từ server và đồng hồ đơn điệu", () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2001-01-01T00:00:00Z"));
  const monotonic = vi.spyOn(performance, "now").mockReturnValue(100);
  initializeServerTime(Date.parse("2026-12-02T18:15:00Z"));
  vi.setSystemTime(new Date("2040-12-31T00:00:00Z"));
  monotonic.mockReturnValue(5100);
  expect(getSyncedNow().toISOString()).toBe("2026-12-02T18:15:05.000Z");
});

it("gộp request đồng bộ, thông báo subscriber và dùng cache server", async () => {
  vi.spyOn(performance, "now").mockReturnValue(100);
  const nowMs = Date.parse("2026-12-02T18:15:00Z");
  let finish!: (value: Response) => void;
  const fetch = vi.fn(
    () =>
      new Promise<Response>((resolve) => {
        finish = resolve;
      }),
  );
  vi.stubGlobal("fetch", fetch);
  const listener = vi.fn();
  const unsubscribe = subscribeServerTime(listener);
  const first = ensureServerTimeSynced();
  const second = ensureServerTimeSynced();
  expect(first).toBe(second);
  finish(new Response(JSON.stringify({ nowMs })));
  await expect(first).resolves.toBe(nowMs);
  await expect(ensureServerTimeSynced()).resolves.toBe(nowMs);
  expect(fetch).toHaveBeenCalledOnce();
  expect(listener).toHaveBeenCalledOnce();
  unsubscribe();
});

it("offline giữ mốc server đã có, không dự phòng về giờ thiết bị", async () => {
  vi.spyOn(performance, "now").mockReturnValue(100);
  const nowMs = Date.parse("2026-12-02T18:15:00Z");
  initializeServerTime(nowMs);
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  await expect(ensureServerTimeSynced()).resolves.toBe(nowMs);
});

it("client chưa có giờ server phải báo lỗi khi endpoint không khả dụng", async () => {
  vi.resetModules();
  const clock = await import("@/shares/lib/server-time");
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  expect(() => clock.getSyncedNow()).toThrow("Chưa đồng bộ giờ server");
  await expect(clock.ensureServerTimeSynced()).rejects.toThrow("offline");
});
