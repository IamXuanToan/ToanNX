import { SCENE_CONFIG } from "../../constants/scene-config";

/**
 * Tạo đồng hồ simulation theo thời gian thực, độc lập số frame được vẽ.
 *
 * @returns Đồng hồ có tick trả delta giây và reset để bỏ thời gian tab ẩn.
 */
export function createSceneClock() {
  let previous: number | null = null;
  return {
    /**
     * Tính delta có giới hạn để tránh nhân vật nhảy khi main thread bị treo.
     *
     * @param timestamp - Timestamp RAF tính bằng mili giây.
     * @returns Số giây kể từ frame trước, tối đa 50ms.
     */
    tick(timestamp: number): number {
      const delta = previous === null ? 0 : Math.max(0, (timestamp - previous) / 1000);
      previous = timestamp;
      return Math.min(delta, SCENE_CONFIG.maxDeltaSeconds);
    },
    /** Bỏ mốc trước khi dừng/tiếp tục để không cộng thời gian ẩn. */
    reset(): void {
      previous = null;
    },
  };
}
