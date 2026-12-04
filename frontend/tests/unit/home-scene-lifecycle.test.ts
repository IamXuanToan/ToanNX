// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { startWeatherScene } from "@/modules/home/lib/canvas/weather-scene";
import type { WeatherCanvasProps } from "@/modules/home/types/scene.types";

describe("Vòng đời renderer Home", () => {
  afterEach(() => vi.restoreAllMocks());
  it("chỉ có một RAF; pause/reduced/hidden dừng scheduling và resume chạy lại", () => {
    const frames = new Map<number, FrameRequestCallback>();
    let nextId = 0;
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      frames.set(++nextId, callback);
      return nextId;
    });
    vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
    const motion = new EventTarget() as MediaQueryList;
    Object.defineProperty(motion, "matches", { value: false, writable: true });
    vi.stubGlobal("matchMedia", () => motion);
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
    const gradient = { addColorStop: vi.fn() };
    const context = new Proxy(
      {},
      {
        get: (_, key) =>
          key === "measureText"
            ? () => ({ width: 30 })
            : key === "createLinearGradient" || key === "createRadialGradient"
              ? () => gradient
              : vi.fn(),
      },
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      context as CanvasRenderingContext2D,
    );
    const canvas = document.createElement("canvas");
    Object.defineProperties(canvas, { clientWidth: { value: 1440 }, clientHeight: { value: 256 } });
    let props: WeatherCanvasProps = { effect: "sunny", paused: false };
    const renderer = startWeatherScene(canvas, () => props);
    const step = (timestamp: number) => {
      const queue = [...frames.values()];
      frames.clear();
      queue.forEach((callback) => callback(timestamp));
    };
    expect(frames.size).toBe(1);
    step(0);
    step(34);
    expect(frames.size).toBe(1);
    props = { ...props, paused: true };
    renderer.invalidate();
    step(68);
    expect(frames.size).toBe(0);
    props = { ...props, paused: false };
    renderer.invalidate();
    step(100);
    expect(frames.size).toBe(1);
    Object.defineProperty(motion, "matches", { value: true });
    motion.dispatchEvent(new Event("change"));
    step(140);
    expect(frames.size).toBe(0);
    Object.defineProperty(motion, "matches", { value: false });
    motion.dispatchEvent(new Event("change"));
    step(180);
    expect(frames.size).toBe(1);
    vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(frames.size).toBe(0);
    vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(frames.size).toBe(1);
    renderer.dispose();
    expect(frames.size).toBe(0);
    motion.dispatchEvent(new Event("change"));
    expect(frames.size).toBe(0);
    vi.unstubAllGlobals();
  });
});
