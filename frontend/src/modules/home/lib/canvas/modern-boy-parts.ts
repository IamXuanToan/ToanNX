/** Tham số vẽ đầu, tóc hiện đại và tai nghe không dây của nhân vật nam. */
export interface ModernHeadParams {
  x: number;
  y: number;
  lookDir?: -1 | 0 | 1;
  isBlinking?: boolean;
  isRelaxed?: boolean;
  hasHeadphones?: boolean;
  hairSway?: number;
  warmGlowAlpha?: number;
}

/** Tham số vẽ phần thân áo khoác streetwear hiện đại và túi đeo chéo. */
export interface ModernTorsoParams {
  x: number;
  y: number;
  facing?: -1 | 1;
  hasCrossbodyBag?: boolean;
  hasHood?: boolean;
}

/**
 * Vẽ đầu, khuôn mặt biểu cảm tự nhiên, kiểu tóc side-part hiện đại và tai nghe over-ear.
 *
 * @param ctx - Ngữ cảnh vẽ Canvas 2D.
 * @param params - Tham số vị trí, hướng nhìn, trạng thái mắt và tai nghe.
 */
export function drawModernBoyHead(ctx: CanvasRenderingContext2D, params: ModernHeadParams): void {
  const {
    x,
    y,
    lookDir = 1,
    isBlinking = false,
    isRelaxed = false,
    hasHeadphones = true,
    hairSway = 0,
    warmGlowAlpha = 0,
  } = params;

  ctx.save();
  ctx.translate(x, y);

  // Cổ & bóng đổ cằm
  ctx.fillStyle = "#ebc099";
  ctx.beginPath();
  ctx.roundRect(-2.1, 4.8, 4.2, 4.2, 1.5);
  ctx.fill();

  // Tai nhỏ
  ctx.fillStyle = "#f2c39d";
  ctx.beginPath();
  ctx.arc(lookDir >= 0 ? -5.8 : 5.8, 0.5, 1.7, 0, Math.PI * 2);
  ctx.fill();

  // Khuôn mặt oval thon gọn
  ctx.fillStyle = "#fcd5b5";
  ctx.beginPath();
  ctx.ellipse(0, 0, 6.2, 6.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ánh sáng ấm từ đèn hiên (ban đêm)
  if (warmGlowAlpha > 0) {
    ctx.fillStyle = `rgba(255, 214, 120, ${warmGlowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.2, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Má hồng nhẹ tự nhiên
  ctx.fillStyle = "rgba(255, 138, 101, 0.32)";
  ctx.beginPath();
  ctx.ellipse(lookDir * 2.2 - 2.2, 1.8, 1.3, 0.8, 0, 0, Math.PI * 2);
  ctx.ellipse(lookDir * 2.2 + 2.4, 1.8, 1.3, 0.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Đôi mắt & lông mày
  const eyeOffsetX = lookDir * 1.1;
  ctx.strokeStyle = "#2b1d15";
  ctx.lineWidth = 0.85;
  ctx.lineCap = "round";

  // Lông mày
  ctx.beginPath();
  ctx.moveTo(eyeOffsetX - 3.3, -2.5);
  ctx.quadraticCurveTo(eyeOffsetX - 2.1, -3.1, eyeOffsetX - 0.9, -2.6);
  ctx.moveTo(eyeOffsetX + 0.9, -2.6);
  ctx.quadraticCurveTo(eyeOffsetX + 2.1, -3.1, eyeOffsetX + 3.3, -2.5);
  ctx.stroke();

  if (isRelaxed || isBlinking) {
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.arc(eyeOffsetX - 2.1, -0.7, 1.2, 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(eyeOffsetX + 2.1, -0.7, 1.2, 0.15, Math.PI * 0.85);
    ctx.stroke();
  } else {
    for (const ex of [eyeOffsetX - 2.1, eyeOffsetX + 2.1]) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(ex, -0.6, 1.35, 1.45, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.arc(ex + lookDir * 0.3, -0.6, 0.95, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex + lookDir * 0.3 - 0.3, -0.95, 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sống mũi nhẹ
  ctx.strokeStyle = "#e3b088";
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(eyeOffsetX * 0.6, -0.4);
  ctx.lineTo(eyeOffsetX * 0.75, 1.0);
  ctx.stroke();

  // Nụ cười thân thiện
  ctx.strokeStyle = "#8d5b4c";
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(eyeOffsetX * 0.6, 2.4, 1.45, 0.15, Math.PI * 0.85);
  ctx.stroke();

  // Kiểu tóc Side-part / Textured Layer hiện đại (nâng cao thoáng mắt, không che lông mày)
  ctx.fillStyle = "#261a14";
  ctx.beginPath();
  ctx.arc(0, -3.1, 6.7, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();

  // Lọn mái layer bay nhẹ phía trên trán
  ctx.fillStyle = "#3a281f";
  ctx.beginPath();
  ctx.moveTo(-5.8, -3.8);
  ctx.quadraticCurveTo(-2.5, -7.8, 1.5 + hairSway, -5.2);
  ctx.quadraticCurveTo(4.2, -7.0, 6.2 + hairSway, -3.5);
  ctx.quadraticCurveTo(2.4, -3.2, -0.8, -4.4);
  ctx.quadraticCurveTo(-3.2, -3.0, -5.8, -3.8);
  ctx.fill();

  // Highlight ánh sáng trên tóc
  ctx.strokeStyle = "#5c4234";
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.arc(-1.2, -5.2, 3.0, Math.PI * 1.15, Math.PI * 1.75);
  ctx.stroke();

  // Tai nghe Over-ear không dây hiện đại gọn gàng
  if (hasHeadphones) {
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(0, -2.2, 6.9, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    const cupX = lookDir >= 0 ? -5.8 : 5.8;
    ctx.fillStyle = "#f1f5f9";
    ctx.beginPath();
    ctx.ellipse(cupX, 0.2, 1.8, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 0.65;
    ctx.stroke();

    // Đèn LED nhỏ trên chụp tai nghe
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(cupX, 1.1, 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Vẽ phần thân áo khoác bomber/hoodie zip hiện đại mặc ngoài áo thun tối màu kèm túi đeo chéo.
 *
 * @param ctx - Ngữ cảnh vẽ Canvas 2D.
 * @param params - Tham số vị trí, hướng mặt và phụ kiện.
 */
export function drawModernBoyUpperBody(
  ctx: CanvasRenderingContext2D,
  params: ModernTorsoParams,
): void {
  const { x, y, facing = 1, hasCrossbodyBag = true, hasHood = true } = params;

  ctx.save();
  ctx.translate(x, y);

  // Mũ hoodie rủ sau gáy
  if (hasHood) {
    ctx.fillStyle = "#dcd2c3";
    ctx.beginPath();
    ctx.arc(-facing * 2.5, -17.5, 5.5, Math.PI * 0.75, Math.PI * 2.25);
    ctx.fill();
  }

  // Thân áo khoác bomber/jacket màu kem ấm
  ctx.fillStyle = "#f5efe6";
  ctx.beginPath();
  ctx.roundRect(-7.5, -19, 15.5, 18.5, [5.5, 5.5, 3.5, 3.5]);
  ctx.fill();
  ctx.strokeStyle = "#ded5c8";
  ctx.lineWidth = 0.7;
  ctx.stroke();

  // Áo thun cổ tròn màu xanh than bên trong (lộ khe khóa mở giữa ngực)
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.moveTo(-2.4, -18.8);
  ctx.lineTo(2.4, -18.8);
  ctx.lineTo(1.5, -4);
  ctx.lineTo(-1.5, -4);
  ctx.closePath();
  ctx.fill();

  // Đường khóa kéo kim loại mảnh dọc mép áo
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(-2.1, -18);
  ctx.lineTo(-1.4, -4);
  ctx.moveTo(2.1, -18);
  ctx.lineTo(1.4, -4);
  ctx.stroke();

  // Viền bo gân ở gấu áo
  ctx.fillStyle = "#d6cfc2";
  ctx.fillRect(-7.2, -2.5, 14.9, 2.2);

  // Dây đeo túi chéo (crossbody) & thân túi nhỏ năng động
  if (hasCrossbodyBag) {
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-facing * 4.5, -18.2);
    ctx.lineTo(facing * 5.2, -5.5);
    ctx.stroke();

    ctx.fillStyle = "#e76f51";
    ctx.beginPath();
    ctx.roundRect(facing * 1.8, -8.5, 6.2, 5.4, 1.5);
    ctx.fill();
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(facing * 4.2, -6.5, 1.4, 1.2);
  }

  ctx.restore();
}

/**
 * Vẽ chiếc giày sneaker streetwear đế trắng phối sọc xanh thời trang.
 *
 * @param ctx - Ngữ cảnh vẽ Canvas 2D.
 * @param x - Tọa độ X gót giày.
 * @param y - Tọa độ Y cổ giày.
 * @param facing - Hướng mũi giày (`1` sang phải, `-1` sang trái).
 */
export function drawModernSneaker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: -1 | 1 = 1,
): void {
  ctx.save();
  ctx.translate(x, y);
  if (facing < 0) ctx.scale(-1, 1);

  // Thân giày navy-xám
  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.roundRect(0, 0, 7.6, 3.6, [1.5, 2.6, 1.2, 1]);
  ctx.fill();

  // Sọc nhấn sneaker hiện đại
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(2.2, 1.1, 3.2, 0.9);

  // Đế cao su trắng
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.roundRect(-0.2, 2.5, 8.0, 1.4, [0.5, 0.8, 1, 1]);
  ctx.fill();

  ctx.restore();
}

/**
 * Vẽ ly cà phê take-away hiện đại có nắp trắng, đai giấy nâu và làn khói ấm.
 *
 * @param ctx - Ngữ cảnh vẽ Canvas 2D.
 * @param x - Tọa độ X tâm ly.
 * @param y - Tọa độ Y miệng ly.
 * @param steamPhase - Pha lắc của khói nóng.
 */
export function drawTakeawayCoffeeCup(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  steamPhase: number,
): void {
  ctx.save();
  ctx.translate(x, y);

  // Thân ly giấy trắng kem
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.moveTo(-2.8, 0);
  ctx.lineTo(2.8, 0);
  ctx.lineTo(2.2, 7.2);
  ctx.lineTo(-2.2, 7.2);
  ctx.closePath();
  ctx.fill();

  // Đai giấy Kraft giữ nhiệt
  ctx.fillStyle = "#c68b59";
  ctx.fillRect(-2.5, 2.1, 5.0, 2.8);

  // Nắp ly đen/xám hiện đại
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.roundRect(-3.2, -1.4, 6.4, 1.7, 0.7);
  ctx.fill();

  // Khói cà phê
  ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(0, -2.5);
  ctx.quadraticCurveTo(-1.8 + steamPhase, -6.5, 1.0, -10);
  ctx.stroke();

  ctx.restore();
}
