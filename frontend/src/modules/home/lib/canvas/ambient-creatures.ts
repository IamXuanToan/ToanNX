/** Tham số vẽ các sinh vật tự nhiên (chim bay xa và bướm quanh khóm hoa). */
export interface AmbientCreaturesParams {
  width: number;
  groundBaseY: number;
  pondX: number;
  cottageX: number;
  time: number;
  effectiveDay: boolean;
  isRainMode: boolean;
  isFogMode: boolean;
  reducedMotion: boolean;
}

/**
 * Vẽ đàn chim nhỏ bay ngang bầu trời xa và bướm lượn quanh hoa/hồ cá vào ban ngày nắng.
 *
 * @param ctx - Ngữ cảnh vẽ Canvas 2D.
 * @param params - Tham số thời tiết, kích thước viewport và tùy chọn giảm chuyển động.
 */
export function drawBirdsAndButterflies(
  ctx: CanvasRenderingContext2D,
  params: AmbientCreaturesParams,
): void {
  const {
    width,
    groundBaseY,
    pondX,
    cottageX,
    time,
    effectiveDay,
    isRainMode,
    isFogMode,
    reducedMotion,
  } = params;

  if (!effectiveDay || isRainMode || isFogMode) return;

  const motionFactor = reducedMotion ? 0.2 : 1;

  // 1. Đàn chim nhỏ bay ngang bầu trời xa
  const birdConfigs = [
    { offset: 0, y: 120, scale: 1.0, speed: 22 },
    { offset: 26, y: 132, scale: 0.85, speed: 22 },
    { offset: 48, y: 114, scale: 0.78, speed: 22 },
    { offset: 180, y: 158, scale: 0.9, speed: 18 },
  ];

  ctx.save();
  ctx.strokeStyle = "rgba(45, 58, 72, 0.55)";
  ctx.lineWidth = 1.4;
  ctx.lineCap = "round";

  for (let i = 0; i < birdConfigs.length; i++) {
    const b = birdConfigs[i];
    const bx = ((time * b.speed * motionFactor + b.offset + width * 0.2) % (width + 160)) - 80;
    const by = b.y + Math.sin(time * 1.8 + i) * 4 * motionFactor;
    const flap = Math.sin(time * 7.5 + i * 1.3) * 3.5 * b.scale;

    ctx.beginPath();
    ctx.moveTo(bx - 7 * b.scale, by - flap);
    ctx.quadraticCurveTo(bx - 3 * b.scale, by - 3 * b.scale, bx, by);
    ctx.quadraticCurveTo(bx + 3 * b.scale, by - 3 * b.scale, bx + 7 * b.scale, by - flap);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Bướm màu pastel bay lượn nhẹ gần bờ hồ và khóm hoa hiên nhà
  const butterflyAnchors = [
    { cx: pondX + 65, cy: groundBaseY - 26, color: "#f9a8d4", phase: 0 },
    { cx: (pondX + cottageX) * 0.5, cy: groundBaseY - 24, color: "#fde047", phase: 2.1 },
    { cx: cottageX - 28, cy: groundBaseY - 28, color: "#93c5fd", phase: 4.3 },
  ];

  for (const bf of butterflyAnchors) {
    const x = bf.cx + Math.sin(time * 1.4 * motionFactor + bf.phase) * 18;
    const y = bf.cy + Math.cos(time * 2.3 * motionFactor + bf.phase) * 7;
    const wingOpen = 2 + Math.abs(Math.sin(time * 9 * motionFactor + bf.phase)) * 3.5;

    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = bf.color;
    ctx.beginPath();
    ctx.ellipse(-wingOpen * 0.5, -1, wingOpen * 0.55, 2.6, -0.35, 0, Math.PI * 2);
    ctx.ellipse(wingOpen * 0.5, -1, wingOpen * 0.55, 2.6, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
