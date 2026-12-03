import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const source = readFileSync(new URL("../../public/notification-sw.js", import.meta.url), "utf8");
const ORIGIN = "https://app.example";

/**
 * Chạy đúng source worker với API trình duyệt giả, không hiện thông báo hệ điều hành thật.
 * @returns Callback sự kiện, client và provider giả để quan sát gửi/điều hướng.
 */
function worker() {
  const handlers = new Map<string, (event: unknown) => void>();
  const existing = {
    url: `${ORIGIN}/en/portal`,
    postMessage: vi.fn(),
    navigate: vi.fn(),
    focus: vi.fn(),
  };
  existing.navigate.mockResolvedValue(existing);
  existing.focus.mockResolvedValue(existing);
  const openWindow = vi.fn().mockResolvedValue(undefined);
  const showNotification = vi.fn().mockResolvedValue(undefined);
  const self = {
    location: { origin: ORIGIN },
    clients: { matchAll: vi.fn().mockResolvedValue([existing]), openWindow, claim: vi.fn() },
    registration: { showNotification },
    skipWaiting: vi.fn(),
    /** Ghi handler source đã đăng ký. @param name - Tên sự kiện. @param callback - Handler worker. */
    addEventListener: (name: string, callback: (event: unknown) => void) =>
      handlers.set(name, callback),
  };
  runInNewContext(source, { self, URL, Date });
  return {
    self,
    existing,
    openWindow,
    showNotification,
    /**
     * Đợi tác vụ waitUntil của sự kiện giả, gồm cả rejection để test thấy lỗi.
     * @param name - Tên sự kiện đã đăng ký.
     * @param values - Nội dung event như data hoặc notification.
     * @returns Promise hoàn tất cùng tác vụ nền của event.
     */
    dispatch: async (name: string, values: Record<string, unknown>) => {
      let pending: Promise<unknown> = Promise.resolve();
      handlers.get(name)?.({
        ...values,
        waitUntil: (value: Promise<unknown>) => {
          pending = value;
        },
      });
      await pending;
    },
  };
}

describe("notification worker", () => {
  it.each([undefined, null, [], {}, { notification_id: 7 }])(
    "bỏ payload thiếu định danh hợp lệ: %j",
    async (payload) => {
      const state = worker();
      await state.dispatch("push", { data: { json: () => payload } });
      expect(state.showNotification).not.toHaveBeenCalled();
      expect(state.existing.postMessage).not.toHaveBeenCalled();
    },
  );

  it("push hợp lệ chỉ làm mới chuông và hiện đúng một popup có link cùng origin", async () => {
    const state = worker();
    const data = {
      notification_id: "qa-id",
      title: "QA",
      body: "Nội dung",
      level: "WARNING",
      link: "/en/portal/profile?tab=notifications",
    };
    await state.dispatch("push", { data: { json: () => ({ data }) } });
    expect(state.existing.postMessage).toHaveBeenCalledExactlyOnceWith({
      type: "notification",
      data,
    });
    expect(state.showNotification).toHaveBeenCalledExactlyOnceWith(
      "ToanNX · QA",
      expect.objectContaining({
        tag: "qa-id",
        body: "Nội dung",
        requireInteraction: true,
        data: { link: `${ORIGIN}${data.link}`, notificationId: "qa-id" },
      }),
    );
  });

  it.each([
    "https://outside.example/private",
    "//outside.example/path",
    "javascript:alert(1)",
    "https://app.example@outside.example",
    "https://",
  ])("click chặn link ngoài/sai: %s", async (link) => {
    const state = worker();
    const close = vi.fn();
    await state.dispatch("notificationclick", { notification: { close, data: { link } } });
    expect(close).toHaveBeenCalledOnce();
    expect(state.existing.navigate).toHaveBeenCalledExactlyOnceWith(`${ORIGIN}/`);
    expect(state.existing.focus).toHaveBeenCalledOnce();
    expect(state.openWindow).not.toHaveBeenCalled();
  });

  it("không điều hướng được tab cũ thì mở tab mới bằng link đã kiểm", async () => {
    const state = worker();
    state.existing.navigate.mockRejectedValue(new Error("Tab closed"));
    await state.dispatch("notificationclick", {
      notification: { close: vi.fn(), data: { link: "/vi/ca-nhan" } },
    });
    expect(state.openWindow).toHaveBeenCalledExactlyOnceWith(`${ORIGIN}/vi/ca-nhan`);
  });
});
