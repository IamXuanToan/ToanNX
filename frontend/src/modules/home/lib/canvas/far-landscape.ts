/** Tham số vẽ lớp đồi xa và mây bồng bềnh trên nền trời. */
export interface FarLandscapeParams {
  width: number;
  height: number;
  groundBaseY: number;
  time: number;
  totalWind: number;
  effectiveDay: boolean;
  isStormMode: boolean;
  isRainMode: boolean;
  isFogMode: boolean;
}

/**
 * Vẽ một cụm mây mềm nhiều khối tròn kiểu Studio Ghibli.
 *
 * @param ctx - Ngữ cảnh vẽ Canvas 2D.
 * @param cx - Tọa độ X tâm cụm mây.
 * @param cy - Tọa độ Y tâm cụm mây.
 * @param scale - Hệ số kích thước cụm mây.
 * @param fillColor - Màu tô cụm mây.
 */
function drawSoftCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  fillColor: string,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = fillColor;

  ctx.beginPath();
  ctx.arc(-26, 4, 15, 0, Math.PI * 2);
  ctx.arc(-8, -6, 21, 0, Math.PI * 2);
  ctx.arc(16, -2, 18, 0, Math.PI * 2);
  ctx.arc(34, 6, 13, 0, Math.PI * 2);
  ctx.roundRect(-28, 2, 64, 15, 7);
  ctx.fill();

  ctx.restore();
}

/**
 * Vẽ 2 tầng đồi xanh mờ phía xa chân trời và các cụm mây trôi chậm theo gió
 * để tạo chiều sâu không gian cho cảnh vật chân trang Home.
 *
 * @param ctx - Ngữ cảnh vẽ Canvas 2D.
 * @param params - Tham số thời tiết, kích thước viewport và tốc độ gió.
 */
export function drawFarHillsAndClouds(
  ctx: CanvasRenderingContext2D,
  params: FarLandscapeParams,
): void {
  const { width, groundBaseY, time, totalWind, effectiveDay, isStormMode, isRainMode, isFogMode } =
    params;

  // 1. Cụm mây trôi chậm ở tầng trời trên
  const cloudAlpha = isFogMode ? 0.28 : isStormMode ? 0.32 : effectiveDay ? 0.65 : 0.16;
  const cloudColor = isStormMode
    ? `rgba(72, 82, 102, ${cloudAlpha})`
    : isRainMode
      ? `rgba(148, 163, 184, ${cloudAlpha})`
      : effectiveDay
        ? `rgba(255, 255, 255, ${cloudAlpha})`
        : `rgba(148, 163, 184, ${cloudAlpha})`;

  const cloudSeeds = [
    { baseX: 0.15, y: 115, scale: 1.05, speed: 5.5 },
    { baseX: 0.48, y: 88, scale: 0.82, speed: 4.2 },
    { baseX: 0.78, y: 132, scale: 1.18, speed: 6.1 },
    { baseX: 0.92, y: 98, scale: 0.75, speed: 3.8 },
  ];

  const driftSpan = width + 220;
  for (const c of cloudSeeds) {
    const cx = ((c.baseX * width + time * (c.speed + totalWind * 2.2)) % driftSpan) - 110;
    drawSoftCloud(ctx, cx, c.y, c.scale, cloudColor);
  }

  // 2. Dãy đồi xa tầng 2 (mờ nhất, cao hơn nhẹ phía chân trời)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, groundBaseY - 26);
  ctx.bezierCurveTo(
    width * 0.18,
    groundBaseY - 68,
    width * 0.36,
    groundBaseY - 34,
    width * 0.55,
    groundBaseY - 58,
  );
  ctx.bezierCurveTo(
    width * 0.74,
    groundBaseY - 82,
    width * 0.88,
    groundBaseY - 40,
    width,
    groundBaseY - 52,
  );
  ctx.lineTo(width, groundBaseY + 20);
  ctx.lineTo(0, groundBaseY + 20);
  ctx.closePath();

  ctx.fillStyle = isStormMode
    ? "rgba(44, 62, 68, 0.38)"
    : effectiveDay
      ? "rgba(128, 182, 138, 0.32)"
      : "rgba(24, 42, 48, 0.42)";
  ctx.fill();

  // 3. Dãy đồi gần hơn tầng 1 (sắc độ rõ hơn nhẹ để tạo chuyển tiếp sang thảm cỏ)
  ctx.beginPath();
  ctx.moveTo(0, groundBaseY - 16);
  ctx.bezierCurveTo(
    width * 0.22,
    groundBaseY - 36,
    width * 0.44,
    groundBaseY - 18,
    width * 0.66,
    groundBaseY - 42,
  );
  ctx.bezierCurveTo(
    width * 0.82,
    groundBaseY - 54,
    width * 0.92,
    groundBaseY - 24,
    width,
    groundBaseY - 28,
  );
  ctx.lineTo(width, groundBaseY + 20);
  ctx.lineTo(0, groundBaseY + 20);
  ctx.closePath();

  ctx.fillStyle = isStormMode
    ? "rgba(38, 60, 52, 0.48)"
    : effectiveDay
      ? "rgba(104, 166, 102, 0.38)"
      : "rgba(18, 38, 30, 0.52)";
  ctx.fill();
  ctx.restore();
}
