import { ENGLISH_LOCALE_CODE } from "@/shares/constants/locale";
import type { WeatherCanvasProps } from "../../types/scene.types";
import {
  drawModernBoyHead,
  drawModernBoyUpperBody,
  drawModernSneaker,
  drawTakeawayCoffeeCup,
} from "./modern-boy-parts";
/** Snapshot vị trí và trạng thái người câu cá trong một frame. */
interface DrawParams {
  isRainMode: boolean;
  effectiveDay: boolean;
  time: number;
  ctx: CanvasRenderingContext2D;
  dockX: number;
  dockY: number;
  treeBaseX: number;
  cottageX: number;
  dogHouseX: number;
  catCondoX: number;
  height: number;
  readProps: () => WeatherCanvasProps;
  tCycle: number;
  drawSpeechBubble: (
    bx: number,
    by: number,
    text: string,
    options?: {
      tailX?: number;
      tailY?: number;
      bg?: string;
      border?: string;
      textColor?: string;
      fontSize?: number;
    },
  ) => void;
  pondX: number;
  pondY: number;
  cottageY: number;
}
/**
 * Vẽ người câu cá theo chu kỳ sinh hoạt.
 *
 * @param params - Snapshot của renderer và hàm vẽ lời thoại theo locale.
 */
export function drawAngler(params: DrawParams): void {
  const {
    isRainMode,
    effectiveDay,
    time,
    ctx,
    dockX,
    dockY,
    treeBaseX,
    cottageX,
    dogHouseX,
    catCondoX,
    height,
    readProps,
    tCycle,
    drawSpeechBubble,
    pondX,
    pondY,
    cottageY,
  } = params;
  // H. NHÂN VẬT BẠN NAM 22 TUỔI CHILL CHILL (THE 22-YEAR-OLD GUY)
  // ==========================================
  const isIndoors = isRainMode;
  const isFishingBite = effectiveDay && !isIndoors && Math.sin(time * 0.9) > 0.78;
  const bobberRipple = isFishingBite ? Math.sin(time * 18) * 3.5 : Math.sin(time * 3.2) * 1.5;

  ctx.save();

  if (!isIndoors && effectiveDay) {
    // --- 1. BAN NGÀY: BẠN NAM (TOÀN 22 TUỔI) Ở BẾN CÂU CÁ & ĐI DẠO KHẮP VƯỜN ---
    const dockGuyX = dockX + 22;
    const dockGuyY = dockY - 3;
    const guyScale = 1.22;

    const treeSpotX = treeBaseX + 35;
    const cottageSpotX = cottageX + 25;
    const dogPetSpotX = dogHouseX - 18;
    const catPetSpotX = catCondoX - 8;
    const groundWalkY = height - 40;

    /**
     * Nội suy chuyển tiếp tư thế bằng smoothstep có clamp.
     *
     * @param p - Tiến độ chuyển tiếp từ 0 đến 1.
     * @returns Tiến độ mượt trong khoảng 0 đến 1.
     */
    const pEase = (p: number) => {
      const clamped = Math.max(0, Math.min(1, p));
      return clamped * clamped * (3 - 2 * clamped);
    };

    // Phân bổ trạng thái hoạt cảnh trong chu trình 84s
    let guyState:
      | "sitting_fishing"
      | "stretching_at_dock"
      | "announcing_walk"
      | "walking_to_tree"
      | "looking_at_tree"
      | "walking_to_cottage"
      | "looking_at_cottage"
      | "petting_dog"
      | "petting_cat"
      | "announcing_return"
      | "walking_to_dock" = "sitting_fishing";

    let currGuyX = dockGuyX;
    let currGuyY = dockGuyY;
    let facingLeft = false;
    let guyBubbleText = "";
    const isCanvasEn = readProps().locale === ENGLISH_LOCALE_CODE;

    if (tCycle < 14) {
      guyState = "sitting_fishing";
      currGuyX = dockGuyX;
      currGuyY = dockGuyY;
      if (tCycle >= 6 && tCycle < 9) {
        guyBubbleText = isCanvasEn ? "Got a bite! 🎣" : "Cắn câu rồi! 🎣";
      }
    } else if (tCycle >= 14 && tCycle < 17) {
      guyState = "stretching_at_dock";
      currGuyX = dockGuyX;
      currGuyY = dockGuyY;
      guyBubbleText = isCanvasEn ? "Haaa~ refreshing ✨" : "Haaa~ sảng khoái ✨";
    } else if (tCycle >= 17 && tCycle < 19) {
      guyState = "announcing_walk";
      currGuyX = dockGuyX;
      currGuyY = dockGuyY;
      facingLeft = true;
      guyBubbleText = isCanvasEn ? "Time for a walk! 🚶‍♂️" : "Chán quá, đi dạo xíu nào! 🚶‍♂️";
    } else if (tCycle >= 19 && tCycle < 24) {
      guyState = "walking_to_tree";
      const p = (tCycle - 19) / 5;
      currGuyX = dockGuyX + (treeSpotX - dockGuyX) * pEase(p);
      currGuyY = groundWalkY;
      facingLeft = true;
    } else if (tCycle >= 24 && tCycle < 28) {
      guyState = "looking_at_tree";
      currGuyX = treeSpotX;
      currGuyY = groundWalkY;
      facingLeft = false;
      guyBubbleText = isCanvasEn ? "Nice shady tree 🍃" : "Cây to râm mát ghê 🍃";
    } else if (tCycle >= 28 && tCycle < 35) {
      guyState = "walking_to_cottage";
      const p = (tCycle - 28) / 7;
      currGuyX = treeSpotX + (cottageSpotX - treeSpotX) * pEase(p);
      currGuyY = groundWalkY;
      facingLeft = false;
    } else if (tCycle >= 35 && tCycle < 39) {
      guyState = "looking_at_cottage";
      currGuyX = cottageSpotX;
      currGuyY = groundWalkY;
      facingLeft = true;
      guyBubbleText = isCanvasEn ? "Home sweet home 🏡✨" : "Nhà mình ấm cúng ghê 🏡✨";
    } else if (tCycle >= 39 && tCycle < 46) {
      guyState = "petting_dog";
      currGuyX = dogPetSpotX;
      currGuyY = groundWalkY;
      facingLeft = true;
      if (tCycle >= 40 && tCycle < 44) {
        guyBubbleText = isCanvasEn ? "Good boy 🥰" : "Chó ngoan của anh nè 🥰";
      }
    } else if (tCycle >= 46 && tCycle < 53) {
      guyState = "petting_cat";
      currGuyX = catPetSpotX;
      currGuyY = groundWalkY;
      facingLeft = true;
      if (tCycle >= 47 && tCycle < 51) {
        guyBubbleText = isCanvasEn ? "Cute kitty 🐱💖" : "Mèo béo ngoan ghê 🐱💖";
      }
    } else if (tCycle >= 53 && tCycle < 56) {
      guyState = "announcing_return";
      currGuyX = catPetSpotX;
      currGuyY = groundWalkY;
      facingLeft = true;
      guyBubbleText = isCanvasEn
        ? "Nice walk, back to fishing! 🎣"
        : "Đi dạo đã ghê, câu tiếp thôi! 🎣";
    } else if (tCycle >= 56 && tCycle < 62) {
      guyState = "walking_to_dock";
      const p = (tCycle - 56) / 6;
      currGuyX = catPetSpotX + (dockGuyX - catPetSpotX) * pEase(p);
      currGuyY = groundWalkY;
      facingLeft = true;
    } else {
      guyState = "sitting_fishing";
      currGuyX = dockGuyX;
      currGuyY = dockGuyY;
      if (tCycle >= 68 && tCycle < 72) {
        guyBubbleText = isCanvasEn ? "Love you both 💖" : "Yêu hai đứa ghê 💖";
      } else if (tCycle >= 75 && tCycle < 78) {
        guyBubbleText = isCanvasEn ? "Got a bite! 🎣" : "Cắn câu rồi! 🎣";
      }
    }

    const isSittingAtDock = guyState === "sitting_fishing";
    const armSway = isFishingBite ? Math.sin(time * 16) * 1.5 : 0;

    // 1. VẼ GHẾ GỖ, XÔ CÁ & CẦN CÂU TẠI BẾN CÂU CÁ
    ctx.save();
    ctx.translate(dockGuyX, dockGuyY);
    ctx.scale(guyScale, guyScale);

    // Bóng đổ dưới ghế
    ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
    ctx.beginPath();
    ctx.ellipse(0, 8, 12, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Chân ghế sồi & thanh giằng chịu lực
    ctx.strokeStyle = "#5a3a22";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-7.5, 1);
    ctx.lineTo(-9, 8);
    ctx.moveTo(5.5, 1);
    ctx.lineTo(7, 8);
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8.2, 4.8);
    ctx.lineTo(6.2, 4.8);
    ctx.stroke();

    // Mặt đệm gỗ ghế bo góc
    ctx.fillStyle = "#8a5832";
    ctx.beginPath();
    ctx.roundRect(-10.5, -1.5, 21, 4.8, [1.8, 1.8, 1.2, 1.2]);
    ctx.fill();
    ctx.strokeStyle = "#5a3a22";
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Xô đựng cá tráng kẽm bên cạnh ghế
    ctx.fillStyle = "#78909c";
    ctx.beginPath();
    ctx.moveTo(-18.5, 1);
    ctx.lineTo(-12.5, 1);
    ctx.lineTo(-13.5, 9);
    ctx.lineTo(-17.5, 9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#546e7a";
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.fillStyle = "#48cae4";
    ctx.fillRect(-17, 2, 4, 2);
    const fishTailWag = Math.sin(time * 6) * 1.5;
    ctx.fillStyle = "#ff7043";
    ctx.beginPath();
    ctx.moveTo(-15, 2);
    ctx.lineTo(-16 + fishTailWag, -1);
    ctx.lineTo(-14 + fishTailWag, -1);
    ctx.closePath();
    ctx.fill();

    // Khi bạn nam đi vắng: Cần câu tre gác nghiêng vào ghế bến
    if (!isSittingAtDock) {
      ctx.strokeStyle = "#a9714b";
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(-6, 2);
      ctx.lineTo(4, -3);
      ctx.stroke();

      ctx.strokeStyle = "#c68b59";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(4, -3);
      ctx.quadraticCurveTo(18, -14, 28, -18);
      ctx.stroke();

      ctx.strokeStyle = "#b0bec5";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(28, -18, 0.8, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // 2. VẼ BẠN NAM THEO TỪNG TRẠNG THÁI
    if (isSittingAtDock) {
      // --- BẠN NAM NGỒI GHẾ CÂU CÁ ---
      ctx.save();
      ctx.translate(dockGuyX, dockGuyY);
      ctx.scale(guyScale, guyScale);

      // Chân bạn nam (quần jogger xám than, giày sneaker trắng)
      ctx.fillStyle = "#374151";
      ctx.beginPath();
      ctx.roundRect(0, -6, 9.5, 5.8, [2.5, 2.5, 2, 2]);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(5.5, -2, 4.8, 8.5, [1.5, 1.5, 2, 2]);
      ctx.fill();
      ctx.fillStyle = "#1f2937";
      ctx.fillRect(5.5, 5, 4.8, 1.5);

      ctx.fillStyle = "#2c333f";
      ctx.beginPath();
      ctx.roundRect(-4.5, -5, 4.5, 10, [2, 2, 2, 2]);
      ctx.fill();
      ctx.fillStyle = "#1a202c";
      ctx.fillRect(-4.5, 3.8, 4.5, 1.4);

      // Sneaker streetwear thời trang
      drawModernSneaker(ctx, 5.2, 6.0, 1);
      drawModernSneaker(ctx, -4.8, 4.8, 1);

      // Áo khoác bomber/hoodie zip hiện đại mặc ngoài áo thun tối + túi chéo
      drawModernBoyUpperBody(ctx, {
        x: 0.2,
        y: -5,
        facing: 1,
        hasCrossbodyBag: true,
        hasHood: true,
      });

      // Hai tay cầm cần câu trúc thư thái
      ctx.strokeStyle = "#f5eee6";
      ctx.lineWidth = 3.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -17);
      ctx.lineTo(7.5, -11 + armSway);
      ctx.lineTo(13.5, -13 + armSway);
      ctx.stroke();

      // Đồng hồ thông minh trên cổ tay
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.roundRect(11.4, -14.2 + armSway, 1.8, 2.6, 0.5);
      ctx.fill();

      ctx.fillStyle = "#fcd5b5";
      ctx.beginPath();
      ctx.arc(13.5, -13 + armSway, 2.1, 0, Math.PI * 2);
      ctx.fill();

      // CẦN CÂU CARBON UỐN CONG MƯỢT MÀ
      const rodStartX = 13.5;
      const rodStartY = -13 + armSway;
      const rodCtrlX = rodStartX + 10;
      const rodCtrlY = rodStartY - 11;
      const rodEndX = 32;
      const rodEndY = -20 + armSway * 1.4;

      ctx.strokeStyle = "#5c4033";
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(rodStartX - 4, rodStartY + 2);
      ctx.lineTo(rodStartX + 2, rodStartY - 1);
      ctx.stroke();

      ctx.fillStyle = "#78909c";
      ctx.beginPath();
      ctx.arc(rodStartX + 1, rodStartY + 3, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffb703";
      ctx.fillRect(rodStartX, rodStartY + 1.8, 1.8, 2.2);

      ctx.strokeStyle = "#a9714b";
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(rodStartX, rodStartY);
      ctx.quadraticCurveTo(rodCtrlX, rodCtrlY, rodEndX, rodEndY);
      ctx.stroke();

      // 3 khoen dẫn cước nằm chính xác trên đường cong Bezier của cần câu
      ctx.fillStyle = "#cbd5e1";
      for (const t of [0.3, 0.6, 0.88]) {
        const omt = 1 - t;
        const gx = omt * omt * rodStartX + 2 * omt * t * rodCtrlX + t * t * rodEndX;
        const gy = omt * omt * rodStartY + 2 * omt * t * rodCtrlY + t * t * rodEndY;
        ctx.beginPath();
        ctx.arc(gx, gy + 0.8, 0.85, 0, Math.PI * 2);
        ctx.fill();
      }

      // Đầu & tóc side-part hiện đại + tai nghe over-ear
      drawModernBoyHead(ctx, {
        x: 0.5,
        y: -29.2,
        lookDir: 1,
        isBlinking: Math.sin(time * 1.3) > 0.95,
        hasHeadphones: true,
        hairSway: Math.sin(time * 3) * 0.5,
      });

      ctx.restore();
    } else if (guyState === "stretching_at_dock") {
      // --- BẠN NAM ĐỨNG VƯƠN VAI TẠI BẾN ---
      ctx.save();
      ctx.translate(dockGuyX, dockGuyY);
      ctx.scale(guyScale, guyScale);

      // Chân đứng thẳng
      ctx.fillStyle = "#374151";
      ctx.beginPath();
      ctx.roundRect(-4.5, -4, 4.2, 13, [1.5, 1.5, 1, 1]);
      ctx.roundRect(1.5, -4, 4.2, 13, [1.5, 1.5, 1, 1]);
      ctx.fill();
      ctx.fillStyle = "#1f2937";
      ctx.fillRect(-4.5, 7.5, 4.2, 1.5);
      ctx.fillRect(1.5, 7.5, 4.2, 1.5);

      // Giày sneaker trắng
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(-5.2, 9, 5.8, 3.2, [1, 2, 2, 1]);
      ctx.roundRect(1.2, 9, 5.8, 3.2, [1, 2, 2, 1]);
      ctx.fill();

      // Thân áo hoodie
      ctx.fillStyle = "#f5eee6";
      ctx.beginPath();
      ctx.roundRect(-7.5, -24, 15, 21, [5, 5, 3, 3]);
      ctx.fill();

      // Hai tay giơ cao qua đầu vươn vai thư giãn
      ctx.strokeStyle = "#f5eee6";
      ctx.lineWidth = 3.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4.5, -20);
      ctx.lineTo(-8, -36);
      ctx.moveTo(4.5, -20);
      ctx.lineTo(8, -36);
      ctx.stroke();

      ctx.fillStyle = "#fcd5b5";
      ctx.beginPath();
      ctx.arc(-8, -37, 2.2, 0, Math.PI * 2);
      ctx.arc(8, -37, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Đầu ngửa nhẹ hít thở không khí trong lành
      ctx.fillStyle = "#fcd5b5";
      ctx.fillRect(-1.5, -26, 3, 3);
      ctx.beginPath();
      ctx.ellipse(0, -30, 6.2, 6.8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(255, 138, 101, 0.4)";
      ctx.beginPath();
      ctx.ellipse(2.5, -28.5, 1.8, 1.1, 0, 0, Math.PI * 2);
      ctx.ellipse(-2.5, -28.5, 1.8, 1.1, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#3d261a";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, -30.5, 1.8, 0.1, Math.PI * 0.9);
      ctx.stroke();

      // Tóc
      ctx.fillStyle = "#3d261a";
      ctx.beginPath();
      ctx.arc(0, -33, 7.2, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();

      ctx.restore();
    } else if (
      guyState === "walking_to_tree" ||
      guyState === "walking_to_cottage" ||
      guyState === "walking_to_dock"
    ) {
      // --- BẠN NAM ĐANG ĐI DẠO BƯỚC CHÂN TỰ NHIÊN ---
      ctx.save();
      ctx.translate(currGuyX, currGuyY);
      ctx.scale(facingLeft ? -guyScale : guyScale, guyScale);

      const legSwing = Math.sin(time * 8) * 5.0;
      const bodyBob = Math.abs(Math.sin(time * 8)) * 1.5;

      // Bóng đổ dưới chân di chuyển
      ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
      ctx.beginPath();
      ctx.ellipse(0, 10.5 - bodyBob * 0.3, 8.5, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Chân sau
      ctx.fillStyle = "#2c333f";
      ctx.beginPath();
      ctx.roundRect(-4.5 - legSwing * 0.8, -4 - bodyBob, 4.2, 13, [1.5, 1.5, 1, 1]);
      ctx.fill();
      ctx.fillStyle = "#f3f4f6";
      ctx.beginPath();
      ctx.roundRect(-5.2 - legSwing * 0.8, 9 - bodyBob, 5.8, 3.2, [1, 2, 2, 1]);
      ctx.fill();

      // Chân trước
      ctx.fillStyle = "#374151";
      ctx.beginPath();
      ctx.roundRect(1.5 + legSwing, -4 - bodyBob, 4.2, 13, [1.5, 1.5, 1, 1]);
      ctx.fill();
      ctx.fillStyle = "#1f2937";
      ctx.fillRect(1.5 + legSwing, 7.5 - bodyBob, 4.2, 1.5);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(1.2 + legSwing, 9 - bodyBob, 5.8, 3.2, [1, 2, 2, 1]);
      ctx.fill();
      ctx.strokeStyle = "#9ca3af";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(1.2 + legSwing, 11.2 - bodyBob);
      ctx.lineTo(7 + legSwing, 11.2 - bodyBob);
      ctx.stroke();

      // Thân áo hoodie oversize
      ctx.fillStyle = "#f5eee6";
      ctx.beginPath();
      ctx.roundRect(-7.5, -24 - bodyBob, 15, 21, [5, 5, 3, 3]);
      ctx.fill();

      ctx.strokeStyle = "#ded4c5";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-4.5, -13 - bodyBob, 9, 7, [2, 2, 2, 2]);
      ctx.stroke();

      // Dây rút hoodie đung đưa
      const cordSway = Math.sin(time * 8 + 1) * 1.5;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-1.8, -20 - bodyBob);
      ctx.lineTo(-2.2 + cordSway, -12 - bodyBob);
      ctx.moveTo(1.8, -20 - bodyBob);
      ctx.lineTo(2.2 + cordSway, -12 - bodyBob);
      ctx.stroke();
      ctx.fillStyle = "#d4af37";
      ctx.fillRect(-2.7 + cordSway, -12 - bodyBob, 1.2, 2);
      ctx.fillRect(1.7 + cordSway, -12 - bodyBob, 1.2, 2);

      // Hai cánh tay vung nhẹ tự nhiên
      const armSwingWalk = -legSwing * 0.9;
      ctx.strokeStyle = "#f5eee6";
      ctx.lineWidth = 3.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4, -18 - bodyBob);
      ctx.lineTo(-8 - armSwingWalk, -9 - bodyBob);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(4, -18 - bodyBob);
      ctx.lineTo(7 + armSwingWalk, -9 - bodyBob);
      ctx.stroke();
      ctx.fillStyle = "#fcd5b5";
      ctx.beginPath();
      ctx.arc(7 + armSwingWalk, -9 - bodyBob, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Đầu & tóc hiện đại khi đi dạo
      drawModernBoyHead(ctx, {
        x: 0.5,
        y: -30.5 - bodyBob,
        lookDir: 1,
        isBlinking: Math.sin(time * 1.4) > 0.95,
        hasHeadphones: true,
        hairSway: Math.sin(time * 4) * 0.45,
      });

      ctx.restore();
    } else if (
      guyState === "looking_at_tree" ||
      guyState === "looking_at_cottage" ||
      guyState === "announcing_walk" ||
      guyState === "announcing_return"
    ) {
      // --- BẠN NAM ĐỨNG NGẮM CẢNH (HAI TAY ĐÚT TÚI HOODIE THƯ THÁI) ---
      ctx.save();
      ctx.translate(currGuyX, currGuyY);
      ctx.scale(facingLeft ? -guyScale : guyScale, guyScale);

      const breathStanding = Math.sin(time * 2.5) * 0.8;

      ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
      ctx.beginPath();
      ctx.ellipse(0, 10.5, 9, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#374151";
      ctx.beginPath();
      ctx.roundRect(-4.5, -4, 4.2, 13, [1.5, 1.5, 1, 1]);
      ctx.roundRect(1.5, -4, 4.2, 13, [1.5, 1.5, 1, 1]);
      ctx.fill();
      ctx.fillStyle = "#1f2937";
      ctx.fillRect(-4.5, 7.5, 4.2, 1.5);
      ctx.fillRect(1.5, 7.5, 4.2, 1.5);

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(-5.2, 9, 5.8, 3.2, [1, 2, 2, 1]);
      ctx.roundRect(1.2, 9, 5.8, 3.2, [1, 2, 2, 1]);
      ctx.fill();

      ctx.fillStyle = "#f5eee6";
      ctx.beginPath();
      ctx.roundRect(-7.5, -24 + breathStanding * 0.4, 15, 21, [5, 5, 3, 3]);
      ctx.fill();

      ctx.strokeStyle = "#ded4c5";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-4.5, -13 + breathStanding * 0.4, 9, 7, [2, 2, 2, 2]);
      ctx.stroke();

      // Hai tay đút túi kangaroo (chill pose)
      ctx.strokeStyle = "#f5eee6";
      ctx.lineWidth = 3.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-5.5, -18 + breathStanding * 0.4);
      ctx.lineTo(-2.5, -10 + breathStanding * 0.4);
      ctx.moveTo(5.5, -18 + breathStanding * 0.4);
      ctx.lineTo(2.5, -10 + breathStanding * 0.4);
      ctx.stroke();

      ctx.fillStyle = "#fcd5b5";
      ctx.fillRect(-1.5, -26 + breathStanding * 0.3, 3, 3);
      ctx.beginPath();
      ctx.ellipse(0.5, -30 + breathStanding * 0.3, 6.2, 6.8, 0.05, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(255, 138, 101, 0.4)";
      ctx.beginPath();
      ctx.ellipse(3.2, -28.5 + breathStanding * 0.3, 1.8, 1.1, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#2d1a10";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(2.8, -31 + breathStanding * 0.3, 1.8, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.fillStyle = "#5c3a21";
      ctx.beginPath();
      ctx.arc(2.8, -30.5 + breathStanding * 0.3, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(2.4, -31 + breathStanding * 0.3, 0.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#8d4f36";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(2.5, -27.5 + breathStanding * 0.3, 1.4, 0.1, Math.PI * 0.9);
      ctx.stroke();

      ctx.fillStyle = "#3d261a";
      ctx.beginPath();
      ctx.arc(0, -32.5 + breathStanding * 0.3, 7.2, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();

      ctx.restore();
    } else {
      // --- BẠN NAM CÚI NGƯỜI XUỐNG VUỐT VE CHÓ HOẶC MÈO ---
      ctx.save();
      ctx.translate(currGuyX, currGuyY);
      ctx.scale(facingLeft ? -guyScale : guyScale, guyScale);

      const petStrokeVal = Math.sin(time * 6) * 1.8;

      ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
      ctx.beginPath();
      ctx.ellipse(0, 10.5, 9, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#374151";
      ctx.beginPath();
      ctx.roundRect(-4.5, -2, 4.5, 11, [2, 2, 1, 1]);
      ctx.roundRect(1.5, -2, 4.5, 11, [2, 2, 1, 1]);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(-5.2, 8.5, 5.8, 3.2, [1, 2, 2, 1]);
      ctx.roundRect(1.2, 8.5, 5.8, 3.2, [1, 2, 2, 1]);
      ctx.fill();

      ctx.fillStyle = "#f5eee6";
      ctx.beginPath();
      ctx.roundRect(-6.5, -20, 15, 18, [6, 6, 4, 4]);
      ctx.fill();

      // Tay phải tì gối, tay trái vươn xuống vuốt ve
      ctx.strokeStyle = "#f5eee6";
      ctx.lineWidth = 3.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(3, -15);
      ctx.lineTo(6, -6);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-2, -15);
      ctx.lineTo(-12, -2 + petStrokeVal);
      ctx.stroke();
      ctx.fillStyle = "#fcd5b5";
      ctx.beginPath();
      ctx.arc(-12, -2 + petStrokeVal, 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#fcd5b5";
      ctx.fillRect(-1.5, -23, 3.2, 3);
      ctx.beginPath();
      ctx.ellipse(0.5, -26.5, 6.2, 6.8, 0.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(255, 138, 101, 0.4)";
      ctx.beginPath();
      ctx.ellipse(3, -25, 1.8, 1.1, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#2d1a10";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(2.5, -26.5, 1.8, 0.1, Math.PI * 0.9);
      ctx.stroke();

      ctx.strokeStyle = "#8d4f36";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(2.2, -24, 1.4, 0.1, Math.PI * 0.9);
      ctx.stroke();

      ctx.fillStyle = "#3d261a";
      ctx.beginPath();
      ctx.arc(0, -29, 7.2, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();

      ctx.restore();
    }

    // 3. BONG BÓNG THOẠI CỦA BẠN NAM
    if (guyBubbleText) {
      const bubbleX =
        isSittingAtDock || guyState === "stretching_at_dock" || guyState === "announcing_walk"
          ? dockGuyX
          : currGuyX;
      const bubbleY = isSittingAtDock ? dockGuyY - 52 : currGuyY - 56;
      drawSpeechBubble(bubbleX, bubbleY, guyBubbleText, {
        tailX: bubbleX,
        tailY: bubbleY + 14,
        border: guyBubbleText.includes("💖") ? "#ff758f" : "#2ec4b6",
        textColor: guyBubbleText.includes("💖") ? "#780016" : "#0f4c5c",
      });
    }

    // 4. DÂY CƯỚC CÂU & PHAO NỔI TRÊN MẶT NƯỚC HỒ (LUÔN HOẠT ĐỘNG DÙ BẠN NAM ĐI DẠO)
    const rodTipWorldX = isSittingAtDock ? dockGuyX + 32 * guyScale : dockGuyX + 28 * guyScale;
    const rodTipWorldY = isSittingAtDock
      ? dockGuyY - 20 * guyScale + armSway * 1.4
      : dockGuyY - 18 * guyScale;
    const bobberX = pondX - 16;
    const bobberY = pondY - 2 + bobberRipple;

    ctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(rodTipWorldX, rodTipWorldY);
    ctx.quadraticCurveTo(
      (rodTipWorldX + bobberX) / 2,
      (rodTipWorldY + bobberY) / 2 + 6,
      bobberX,
      bobberY,
    );
    ctx.stroke();

    ctx.fillStyle = "#e63946";
    ctx.beginPath();
    ctx.arc(bobberX, bobberY, 2.8, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(bobberX, bobberY, 2.8, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = "#1d3557";
    ctx.lineWidth = 0.6;
    ctx.stroke();

    if (isFishingBite) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(bobberX, bobberY + 2, 8, 3.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(bobberX, bobberY + 2, 14, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (isIndoors) {
    // --- 2. KHI MƯA BÃO: BẠN NAM ĐỨNG TRÚ MƯA DƯỚI HIÊN NHÀ GHIBLI ---
    const porchGuyX = cottageX + 14;
    const porchGuyY = cottageY - 4;
    const porchScale = 1.22;

    ctx.save();
    ctx.translate(porchGuyX, porchGuyY);
    ctx.scale(porchScale, porchScale);

    // Bóng đổ dưới chân
    ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
    ctx.beginPath();
    ctx.ellipse(2, 9, 8.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Chân quần jeans ống đứng & giày sneaker streetwear
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.roundRect(-3.2, -8, 4.4, 14, [1.5, 1.5, 1, 1]);
    ctx.roundRect(2.4, -8, 4.4, 14, [1.5, 1.5, 1, 1]);
    ctx.fill();
    drawModernSneaker(ctx, -3.5, 5.2, 1);
    drawModernSneaker(ctx, 2.2, 5.2, 1);

    // Áo khoác streetwear hiện đại + áo thun trong + túi chéo
    drawModernBoyUpperBody(ctx, {
      x: 1.5,
      y: -7,
      facing: 1,
      hasCrossbodyBag: true,
      hasHood: true,
    });

    // Hai tay cầm ly cà phê take-away hiện đại
    ctx.fillStyle = "#fcd5b5";
    ctx.beginPath();
    ctx.arc(1.2, -12.5, 2.0, 0, Math.PI * 2);
    ctx.arc(7.6, -12.5, 2.0, 0, Math.PI * 2);
    ctx.fill();

    drawTakeawayCoffeeCup(ctx, 4.5, -16, Math.sin(time * 4) * 2.2);

    // Đầu tóc side-part + tai nghe over-ear thư giãn ngắm mưa
    drawModernBoyHead(ctx, {
      x: 1.8,
      y: -31.8,
      lookDir: 1,
      isRelaxed: true,
      hasHeadphones: true,
      hairSway: Math.sin(time * 2.5) * 0.35,
    });

    ctx.restore();

    // Bong bóng ngắm mưa đặt cao hẳn phía trên đầu (không che mặt)
    drawSpeechBubble(
      porchGuyX - 6,
      porchGuyY - 82,
      readProps().locale === ENGLISH_LOCALE_CODE ? "Cozy rain ☕" : "Mưa chill quá ☕",
      {
        tailX: porchGuyX + 2,
        tailY: porchGuyY - 56,
        bg: "#ffffff",
        border: "#457b9d",
        textColor: "#1d3557",
        fontSize: 9.5,
      },
    );
  } else {
    // --- 3. BAN ĐÊM TRỜI QUANG: BẠN NAM NGỒI GHẾ GỖ HIÊN NHÀ NGẮM SAO ---
    const nightGuyX = cottageX + 26;
    const nightGuyY = cottageY - 4;
    const nightScale = 1.22;

    ctx.save();
    ctx.translate(nightGuyX, nightGuyY);
    ctx.scale(nightScale, nightScale);

    // Ghế gỗ hiên nhà
    ctx.fillStyle = "#4a3319";
    ctx.fillRect(-10, 0, 16, 5);
    ctx.fillRect(-8, 5, 3, 7);
    ctx.fillRect(3, 5, 3, 7);

    // Quần & sneaker ngồi thư giãn
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.roundRect(-2, -6, 6.5, 11, 2);
    ctx.fill();
    drawModernSneaker(ctx, 0.5, 4.5, 1);

    // Áo khoác streetwear ban đêm
    drawModernBoyUpperBody(ctx, {
      x: 0.5,
      y: -6,
      facing: 1,
      hasCrossbodyBag: false,
      hasHood: true,
    });

    // Ly trà/cà phê ấm trên tay
    drawTakeawayCoffeeCup(ctx, 7.2, -14.5, Math.sin(time * 3.5) * 1.8);

    // Đầu tóc hiện đại với ánh đèn hiên hắt nhẹ & tai nghe chill ngắm sao
    drawModernBoyHead(ctx, {
      x: 0.8,
      y: -30.5,
      lookDir: 1,
      isBlinking: Math.sin(time * 1.1) > 0.94,
      hasHeadphones: true,
      warmGlowAlpha: 0.25,
    });

    ctx.restore();
  }

  ctx.restore();
}
