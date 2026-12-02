/** Tham số vẽ các chi tiết sân vườn trung tâm nối liền hồ cá với hiên nhà. */
export interface MidgroundGardenParams {
  groundBaseY: number;
  pathStartX: number;
  pathEndX: number;
  time: number;
  totalWind: number;
  effectiveDay: boolean;
  isStormMode: boolean;
}

/**
 * Vẽ chiếc ghế gỗ công viên nhỏ gọn hướng ra bờ hồ.
 *
 * @param ctx - Ngữ cảnh vẽ Canvas 2D.
 * @param x - Tọa độ X tâm ghế.
 * @param y - Tọa độ Y chân ghế.
 * @param effectiveDay - Có phải ban ngày không.
 */
function drawGardenBench(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  effectiveDay: boolean,
): void {
  ctx.save();
  ctx.translate(x, y);

  // Bóng đổ dưới chân ghế
  ctx.beginPath();
  ctx.ellipse(0, 2, 26, 4.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
  ctx.fill();

  const legColor = effectiveDay ? "#4a3222" : "#1c120c";
  const woodLight = effectiveDay ? "#b87d4b" : "#4b3320";
  const woodDark = effectiveDay ? "#966137" : "#3a2617";

  // 4 chân ghế
  ctx.fillStyle = legColor;
  ctx.fillRect(-19, -14, 3.5, 14);
  ctx.fillRect(15.5, -14, 3.5, 14);
  ctx.fillRect(-17, -28, 3, 16);
  ctx.fillRect(14, -28, 3, 16);

  // Thanh tựa lưng (2 thanh ngang)
  ctx.fillStyle = woodLight;
  ctx.beginPath();
  ctx.roundRect(-22, -28, 44, 5, 2);
  ctx.roundRect(-22, -21, 44, 4.5, 2);
  ctx.fill();

  // Mặt ngồi
  ctx.fillStyle = woodDark;
  ctx.beginPath();
  ctx.roundRect(-24, -14, 48, 5, 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Vẽ cột đèn lồng sân vườn bằng gỗ/sắt, tự bật ánh sáng vàng ấm khi ban đêm hoặc bão.
 *
 * @param ctx - Ngữ cảnh vẽ Canvas 2D.
 * @param x - Tọa độ X chân cột đèn.
 * @param y - Tọa độ Y chân cột đèn.
 * @param effectiveDay - Có phải ban ngày không.
 * @param isStormMode - Có phải trời bão tối không.
 * @param time - Thời gian diễn hoạt (dùng nhấp nháy nhẹ ánh sáng).
 */
function drawGardenLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  effectiveDay: boolean,
  isStormMode: boolean,
  time: number,
): void {
  const isLit = !effectiveDay || isStormMode;
  ctx.save();
  ctx.translate(x, y);

  // Bóng đổ chân cột
  ctx.beginPath();
  ctx.ellipse(0, 2, 8, 3, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0, 0, 0, 0.2)";
  ctx.fill();

  // Trụ cột & tay vươn
  ctx.strokeStyle = effectiveDay ? "#3c3b40" : "#1b1b20";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -56);
  ctx.quadraticCurveTo(0, -64, 10, -64);
  ctx.lineTo(13, -60);
  ctx.stroke();

  // Lồng đèn treo
  const lx = 13;
  const ly = -54;

  if (isLit) {
    const pulse = 0.88 + Math.sin(time * 4.2) * 0.12;
    const glow = ctx.createRadialGradient(lx, ly + 4, 2, lx, ly + 4, 34);
    glow.addColorStop(0, `rgba(255, 214, 112, ${0.62 * pulse})`);
    glow.addColorStop(0.45, `rgba(255, 180, 70, ${0.24 * pulse})`);
    glow.addColorStop(1, "rgba(255, 160, 50, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly + 4, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mái chóp lồng đèn
  ctx.fillStyle = effectiveDay ? "#2d2d34" : "#141418";
  ctx.beginPath();
  ctx.moveTo(lx - 7, ly);
  ctx.lineTo(lx, ly - 6);
  ctx.lineTo(lx + 7, ly);
  ctx.closePath();
  ctx.fill();

  // Thân kính đèn
  ctx.fillStyle = isLit ? "#ffe184" : "rgba(225, 238, 248, 0.78)";
  ctx.beginPath();
  ctx.roundRect(lx - 4.5, ly, 9, 10, 2);
  ctx.fill();
  ctx.strokeStyle = effectiveDay ? "#3c3b40" : "#1b1b20";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

/**
 * Vẽ các khóm cỏ lau và hoa cúc dại rải tự nhiên dọc khoảng giữa bãi cỏ, đung đưa theo gió.
 *
 * @param ctx - Ngữ cảnh vẽ Canvas 2D.
 * @param params - Tham số vùng giữa sân, thời gian và tốc độ gió.
 */
export function drawMidgroundGarden(
  ctx: CanvasRenderingContext2D,
  params: MidgroundGardenParams,
): void {
  const { groundBaseY, pathStartX, pathEndX, time, totalWind, effectiveDay, isStormMode } = params;
  const span = pathEndX - pathStartX;
  if (span < 120) return;

  const benchX = pathStartX + span * 0.42;
  const lanternX = benchX + 40;

  // Khóm cỏ lau & hoa dại trang trí rải dọc khoảng giữa
  const wildPatches = [0.16, 0.28, 0.58, 0.72, 0.85];
  for (let i = 0; i < wildPatches.length; i++) {
    const px = pathStartX + span * wildPatches[i];
    const py = groundBaseY + (i % 2 === 0 ? -4 : 10);
    const sway = Math.sin(time * 2.1 + i * 1.4) * (1.8 + totalWind * 1.1);

    ctx.save();
    ctx.strokeStyle = effectiveDay ? "#458335" : "#193a1f";
    ctx.lineWidth = 1.4;
    for (let b = -1; b <= 1; b++) {
      ctx.beginPath();
      ctx.moveTo(px + b * 3, py);
      ctx.quadraticCurveTo(px + b * 4 + sway * 0.6, py - 9, px + b * 5 + sway, py - 15 - (b % 2));
      ctx.stroke();
    }

    // Bông hoa nhỏ đầu ngọn cỏ
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.arc(px + sway, py - 15, 2.3, 0, Math.PI * 2);
      ctx.fillStyle = effectiveDay ? (i === 0 ? "#fde047" : "#f9a8d4") : "#64748b";
      ctx.fill();
    }
    ctx.restore();
  }

  drawGardenBench(ctx, benchX, groundBaseY - 2, effectiveDay);
  drawGardenLantern(ctx, lanternX, groundBaseY - 1, effectiveDay, isStormMode, time);
}
