import { SCENE_CONFIG } from "../../constants/scene-config";
import type { SceneQuality } from "../../types/scene.types";

/**
 * Tính ngân sách pixel và hạt theo diện tích vẽ thực, không theo kích thước màn hình.
 *
 * @param width - Chiều rộng CSS của khung cảnh.
 * @param height - Chiều cao CSS của khung cảnh.
 * @param deviceDpr - DPR thiết bị.
 * @param quality - Cấu hình tiết kiệm hoặc tự động.
 * @returns DPR an toàn và hệ số mật độ hạt.
 */
export function getSceneQuality(
  width: number,
  height: number,
  deviceDpr: number,
  quality: SceneQuality,
) {
  return {
    dpr: Math.min(
      quality === "low" ? 1 : SCENE_CONFIG.maxDpr,
      deviceDpr || 1,
      Math.sqrt(SCENE_CONFIG.maxPixels / Math.max(1, width * height)),
    ),
    density: quality === "low" ? 0.35 : 0.65,
  };
}
