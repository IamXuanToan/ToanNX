/** Ngân sách canvas: một surface chính và tối đa một cache nhỏ cho nhà. */
export const SCENE_CONFIG = {
  desktopQuery: "(min-width: 768px)",
  reducedMotionQuery: "(prefers-reduced-motion: reduce)",
  fps: 30,
  maxDeltaSeconds: 0.05,
  maxPixels: 2_000_000,
  maxDpr: 1.5,
  referenceFps: 60,
  cycleSeconds: 84,
  qualityKey: "home_scene_quality",
  pausedKey: "home_scene_paused",
} as const;
