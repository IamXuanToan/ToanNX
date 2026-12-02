import { describe, expect, it } from "vitest";
import { createSceneClock } from "@/modules/home/lib/canvas/scene-clock";
import { getSceneQuality } from "@/modules/home/lib/canvas/scene-quality";
import { getSceneLayout } from "@/modules/home/lib/canvas/scene-layout";

describe("Đồng hồ và ngân sách khung cảnh Home", () => {
  it.each([30, 60, 120])("chu kỳ có cùng thời lượng ở %iHz", (hz) => {
    const clock = createSceneClock();
    let elapsed = 0;
    for (let frame = 0; frame <= hz * 84; frame++) elapsed += clock.tick((frame * 1000) / hz);
    expect(elapsed).toBeCloseTo(84, 6);
  });
  it("không cộng thời gian ẩn và giới hạn bước khi main thread treo", () => {
    const clock = createSceneClock();
    clock.tick(0);
    expect(clock.tick(1000)).toBe(0.05);
    clock.reset();
    expect(clock.tick(90_000)).toBe(0);
    expect(clock.tick(90_033)).toBeCloseTo(0.033);
  });
  it("màn 4K không cấp phát backing buffer vượt ngân sách", () => {
    const quality = getSceneQuality(3840, 2160, 3, "auto");
    expect(3840 * 2160 * quality.dpr ** 2).toBeLessThanOrEqual(2_000_001);
    expect(getSceneQuality(1440, 256, 3, "low").dpr).toBe(1);
    expect(getSceneQuality(1440, 256, 3, "low").density).toBeLessThan(
      getSceneQuality(1440, 256, 3, "auto").density,
    );
  });
  it.each([768, 1280, 1440, 3840])("các mốc không đè hồ lên nhà ở rộng %ipx", (width) => {
    const layout = getSceneLayout(width, 256);
    expect(layout.pondX + layout.pondRadiusX).toBeLessThan(layout.catCondoX);
    expect(layout.catCondoX).toBeLessThan(layout.dogHouseX);
    expect(layout.dogHouseX).toBeLessThan(layout.cottageX);
    expect(layout.treeScale * 500).toBeLessThanOrEqual(layout.groundBaseY);
  });
});
