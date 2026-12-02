/** Tham số cập nhật và vẽ các kịch bản ngẫu nhiên theo thời gian thực trên Canvas. */
export interface RandomSceneParams {
  width: number;
  groundBaseY: number;
  treeBaseX: number;
  pondX: number;
  pondY: number;
  pondRadiusX: number;
  benchX: number;
  dogHouseX: number;
  time: number;
  dt: number;
  effectiveDay: boolean;
  isRainMode: boolean;
  isFogMode: boolean;
  reducedMotion: boolean;
}

/** Trạng thái kịch bản chim nhỏ bay xuống đậu nghỉ trên sân vườn. */
interface BirdVisitState {
  active: boolean;
  progress: number;
  duration: number;
  cooldown: number;
  target: "bench" | "doghouse";
}

/** Trạng thái kịch bản cá Koi nhảy đớp mồi trên mặt hồ. */
interface KoiJumpState {
  active: boolean;
  progress: number;
  duration: number;
  cooldown: number;
  offsetX: number;
  color: string;
}

/**
 * Nội suy mượt bậc 3 (`easeInOutCubic`).
 *
 * @param t - Tiến độ `[0..1]`.
 * @returns Giá trị đã làm mượt.
 */
function easeInOut(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

/**
 * Tạo bộ điều phối các kịch bản ngẫu nhiên mượt mà trên khung cảnh trang Home:
 * - Chú chim nhỏ bay xuống đậu nghỉ trên ghế gỗ / mái chuồng chó rồi bay đi.
 * - Cá Koi nhảy parabol khỏi mặt hồ và tạo 2 vòng sóng lan tỏa.
 * - Chú cú mèo đậu trên chạc cây cổ thụ vào ban đêm và chớp mắt tự nhiên.
 *
 * @returns Đối tượng chứa hàm `updateAndDraw` gọi mỗi frame.
 */
export function createRandomSceneDirector() {
  const birdVisit: BirdVisitState = {
    active: false,
    progress: 0,
    duration: 9.5,
    cooldown: 4.5,
    target: "bench",
  };

  const koiJump: KoiJumpState = {
    active: false,
    progress: 0,
    duration: 1.45,
    cooldown: 3.5,
    offsetX: 0,
    color: "#ff6b35",
  };

  /**
   * Cập nhật trạng thái các kịch bản ngẫu nhiên và vẽ lên Canvas 2D.
   *
   * @param ctx - Ngữ cảnh vẽ Canvas 2D.
   * @param params - Tham số tọa độ cảnh vật, thời gian và thời tiết.
   */
  const updateAndDraw = (ctx: CanvasRenderingContext2D, params: RandomSceneParams): void => {
    const {
      width,
      groundBaseY,
      treeBaseX,
      pondX,
      pondY,
      pondRadiusX,
      benchX,
      dogHouseX,
      time,
      dt,
      effectiveDay,
      isRainMode,
      isFogMode,
      reducedMotion,
    } = params;

    if (reducedMotion) return;

    // 1. Cá Koi nhảy đớp mồi trên hồ (hoạt động cả ngày nắng và đêm quang mây)
    if (!isRainMode) {
      if (!koiJump.active) {
        koiJump.cooldown -= dt;
        if (koiJump.cooldown <= 0) {
          koiJump.active = true;
          koiJump.progress = 0;
          koiJump.offsetX = (Math.random() - 0.5) * pondRadiusX * 0.9;
          koiJump.color = Math.random() > 0.45 ? "#ff6b35" : "#ffd166";
        }
      } else {
        koiJump.progress += dt / koiJump.duration;
        if (koiJump.progress >= 1) {
          koiJump.active = false;
          koiJump.cooldown = 7 + Math.random() * 7;
        } else {
          const p = koiJump.progress;
          const jumpX = pondX + koiJump.offsetX + (p - 0.5) * 26;
          const arc = Math.sin(p * Math.PI);
          const jumpY = pondY - arc * 24;

          // Cá Koi nhảy theo quỹ đạo parabol
          if (p < 0.78) {
            const angle = (p - 0.39) * 2.1;
            ctx.save();
            ctx.translate(jumpX, jumpY);
            ctx.rotate(angle);
            ctx.fillStyle = koiJump.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, 5.5, 2.4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-4.5, 0);
            ctx.lineTo(-8.5, -2.5);
            ctx.lineTo(-8.5, 2.5);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // Gợn sóng đôi khi cá vừa phóng lên hoặc rơi xuống mặt nước
          if (p > 0.68) {
            const rProgress = (p - 0.68) / 0.32;
            const alpha = Math.max(0, 0.75 * (1 - rProgress));
            ctx.save();
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.ellipse(
              pondX + koiJump.offsetX + 10,
              pondY + 1,
              4 + rProgress * 15,
              1.6 + rProgress * 5,
              0,
              0,
              Math.PI * 2,
            );
            ctx.stroke();
            ctx.restore();
          }
        }
      }
    }

    // 2. Chim nhỏ bay xuống đậu nghỉ trên ghế gỗ hoặc nóc chuồng chó vào ban ngày nắng
    if (effectiveDay && !isRainMode && !isFogMode) {
      if (!birdVisit.active) {
        birdVisit.cooldown -= dt;
        if (birdVisit.cooldown <= 0) {
          birdVisit.active = true;
          birdVisit.progress = 0;
          birdVisit.target = Math.random() > 0.4 ? "bench" : "doghouse";
        }
      } else {
        birdVisit.progress += dt / birdVisit.duration;
        if (birdVisit.progress >= 1) {
          birdVisit.active = false;
          birdVisit.cooldown = 10 + Math.random() * 10;
        } else {
          const p = birdVisit.progress;
          const perchX = birdVisit.target === "bench" ? benchX + 12 : dogHouseX + 31;
          const perchY = birdVisit.target === "bench" ? groundBaseY - 31 : groundBaseY - 72;

          let bx = perchX;
          let by = perchY;
          let isPerched = false;

          if (p < 0.25) {
            const k = easeInOut(p / 0.25);
            bx = perchX - 180 * (1 - k);
            by = perchY - 120 * (1 - k) - Math.sin(k * Math.PI) * 28;
          } else if (p < 0.75) {
            isPerched = true;
            bx = perchX;
            by = perchY - Math.abs(Math.sin(time * 5)) * 1.2;
          } else {
            const k = easeInOut((p - 0.75) / 0.25);
            bx = perchX + 200 * k;
            by = perchY - 135 * k - Math.sin(k * Math.PI) * 24;
          }

          ctx.save();
          ctx.translate(bx, by);
          if (!isPerched) {
            const flap = Math.sin(time * 16) * 4;
            ctx.fillStyle = "#5b8fb9";
            ctx.beginPath();
            ctx.ellipse(0, 0, 5.2, 3.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#3b6991";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-1, -1);
            ctx.quadraticCurveTo(-5, -4 - flap, -8, -1 - flap);
            ctx.stroke();
          } else {
            // Chim đậu nghiêng đầu hót líu lo
            const tilt = Math.sin(time * 3.5) * 0.12;
            ctx.rotate(tilt);
            ctx.fillStyle = "#5b8fb9";
            ctx.beginPath();
            ctx.ellipse(0, 0, 5.2, 3.6, -0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(4, -3.5, 3, 0, Math.PI * 2);
            ctx.fill();
            // Mỏ vàng
            ctx.fillStyle = "#f4a261";
            ctx.beginPath();
            ctx.moveTo(6.5, -4);
            ctx.lineTo(9.5, -3);
            ctx.lineTo(6.5, -2);
            ctx.closePath();
            ctx.fill();
            // Mắt đen
            ctx.fillStyle = "#0f172a";
            ctx.beginPath();
            ctx.arc(5, -4, 0.8, 0, Math.PI * 2);
            ctx.fill();

            // Nốt nhạc nhỏ bay lên khi hót
            if (p > 0.35 && p < 0.65) {
              const noteY = -12 - ((time * 14) % 12);
              ctx.fillStyle = "rgba(59, 105, 145, 0.85)";
              ctx.font = "bold 9px sans-serif";
              ctx.fillText("♫", 6, noteY);
            }
          }
          ctx.restore();
        }
      }
    }

    // 3. Cú mèo đậu trên chạc cây cổ thụ vào ban đêm
    if (!effectiveDay && !isRainMode && width >= 900) {
      const owlX = treeBaseX + 32;
      const owlY = groundBaseY - 122;
      const isBlinking = Math.sin(time * 1.4) > 0.94;

      ctx.save();
      ctx.translate(owlX, owlY);

      // Thân cú mèo nâu ấm
      ctx.fillStyle = "#6b4c35";
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.5, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bụng sáng màu
      ctx.fillStyle = "#d9c2a3";
      ctx.beginPath();
      ctx.ellipse(0, 2.5, 4, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Đôi tai nhỏ
      ctx.fillStyle = "#543a27";
      ctx.beginPath();
      ctx.moveTo(-5, -6);
      ctx.lineTo(-7, -10);
      ctx.lineTo(-2, -7);
      ctx.moveTo(5, -6);
      ctx.lineTo(7, -10);
      ctx.lineTo(2, -7);
      ctx.fill();

      // Đôi mắt vàng chớp chậm
      if (isBlinking) {
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-4, -3);
        ctx.lineTo(-1, -3);
        ctx.moveTo(1, -3);
        ctx.lineTo(4, -3);
        ctx.stroke();
      } else {
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(-2.5, -3, 2, 0, Math.PI * 2);
        ctx.arc(2.5, -3, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(-2.5, -3, 0.9, 0, Math.PI * 2);
        ctx.arc(2.5, -3, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  };

  return { updateAndDraw };
}
