import { ENGLISH_LOCALE_CODE } from "@/shares/constants/locale";
import type { WeatherCanvasProps } from "../../types/scene.types";
/** Snapshot vị trí và trạng thái thú cưng trong một frame. */
interface DrawParams {
  effectiveDay: boolean;
  dockX: number;
  cottageX: number;
  height: number;
  cottageY: number;
  dockY: number;
  thief: {
    active: boolean;
    state: "sneaking" | "alerted" | "bitten" | "fleeing";
    x: number;
    y: number;
    speed: number;
    bubbleText: string;
    timer: number;
  };
  dogHouseX: number;
  ctx: CanvasRenderingContext2D;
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
  readProps: () => WeatherCanvasProps;
  isIndoors: boolean;
  dogHouseY: number;
  tCycle: number;
  treeBaseX: number;
  time: number;
  catCondoX: number;
  catCondoY: number;
  groundBaseY: number;
}
/**
 * Vẽ chó và mèo theo cùng mặt đất, đường đi và thời gian của nhân vật.
 *
 * @param params - Snapshot của renderer và hàm vẽ lời thoại theo locale.
 */
export function drawPets(params: DrawParams): void {
  const {
    effectiveDay,
    dockX,
    cottageX,
    height,
    cottageY,
    dockY,
    thief,
    dogHouseX,
    ctx,
    drawSpeechBubble,
    readProps,
    isIndoors,
    dogHouseY,
    tCycle,
    treeBaseX,
    time,
    catCondoX,
    catCondoY,
    groundBaseY,
  } = params;
  const targetDogX = effectiveDay ? dockX - 32 : cottageX - 16;
  const targetDogY = effectiveDay ? height - 38 : cottageY + 8;
  const targetCatX = effectiveDay ? dockX + 50 : cottageX + 50;
  const targetCatY = effectiveDay ? dockY - 3 : cottageY + 6;

  // ----------------------------------------
  // 1. CHÚ CHÓ (THE DOG - TO LỚN, KHỎE KHOẮN)
  // ----------------------------------------
  const isDogChasing =
    thief.active &&
    (thief.state === "bitten" || thief.state === "alerted" || thief.state === "fleeing");

  if (isDogChasing) {
    // --- CHÓ ĐUỔI THEO KHÁCH ĐÊM ---
    const dogChaseX =
      thief.state === "bitten" ? thief.x + 22 : Math.max(dogHouseX - 60, thief.x + 32);
    const dogChaseY = height - 38;

    ctx.save();
    ctx.translate(dogChaseX, dogChaseY);
    ctx.scale(-1.22, 1.22); // Phóng to 1.22x quay mặt sang trái

    // Thân chó chồm lên
    ctx.beginPath();
    ctx.ellipse(0, -6, 17, 10, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = "#e09f4a";
    ctx.fill();

    // Đuôi dựng đứng báo động
    ctx.beginPath();
    ctx.moveTo(15, -4);
    ctx.lineTo(24, -14);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#e09f4a";
    ctx.stroke();

    // Chân chó sải bước lao tới
    ctx.strokeStyle = "#c98836";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-18, 8);
    ctx.moveTo(8, 0);
    ctx.lineTo(4, 8);
    ctx.stroke();

    // Đầu chó lao tới sủa
    ctx.beginPath();
    ctx.arc(-14, -12, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#e09f4a";
    ctx.fill();

    // Tai chó dựng đứng
    ctx.fillStyle = "#b87528";
    ctx.beginPath();
    ctx.ellipse(-10, -18, 3.5, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Mõm chó đang há to sủa
    ctx.fillStyle = "#faebd7";
    ctx.beginPath();
    ctx.ellipse(-20, -10, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e63946";
    ctx.beginPath();
    ctx.arc(-22, -9, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Mắt tròn bảo vệ nhà
    ctx.fillStyle = "#1e130c";
    ctx.beginPath();
    ctx.arc(-16, -14, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Bong bóng thoại sủa của chó
    drawSpeechBubble(
      -45,
      -42,
      readProps().locale === ENGLISH_LOCALE_CODE ? "WOOF WOOF! 🐕" : "GÂU GÂU! 🐕",
      {
        tailX: -24,
        tailY: -26,
        bg: "#ffffff",
        border: "#e63946",
        textColor: "#d90429",
        fontSize: 9.5,
      },
    );

    ctx.restore();
  } else if (isIndoors) {
    // --- CHÓ NẰM TRONG CHUỒNG CỦA MÌNH (TRÚ MƯA) ---
    const dogHeadX = dogHouseX + 31;
    const dogHeadY = dogHouseY - 19;

    ctx.save();
    ctx.translate(dogHeadX, dogHeadY);
    ctx.scale(0.92, 0.92); // Khớp tỷ lệ 0.72 của chuồng chó

    // Tai tam giác vểnh nhẹ có vành tai hồng (Shiba Inu)
    ctx.fillStyle = "#d98b36";
    ctx.beginPath();
    ctx.moveTo(-9, -3);
    ctx.lineTo(-10.5, -13.5);
    ctx.lineTo(-2.5, -8.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(9, -3);
    ctx.lineTo(10.5, -13.5);
    ctx.lineTo(2.5, -8.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#f4a29e";
    ctx.beginPath();
    ctx.moveTo(-8.2, -4.5);
    ctx.lineTo(-9.2, -11.2);
    ctx.lineTo(-4.0, -7.8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8.2, -4.5);
    ctx.lineTo(9.2, -11.2);
    ctx.lineTo(4.0, -7.8);
    ctx.closePath();
    ctx.fill();

    // Đầu chú chó Shiba 2 tông màu vàng cam ấm
    const dogHeadGrad = ctx.createRadialGradient(-2, -3, 2, 0, 0, 12);
    dogHeadGrad.addColorStop(0, "#f2b368");
    dogHeadGrad.addColorStop(0.7, "#e59a45");
    dogHeadGrad.addColorStop(1, "#c97d2c");
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fillStyle = dogHeadGrad;
    ctx.fill();

    // Mảng má & mõm trắng kem đặc trưng của Shiba Inu
    ctx.fillStyle = "#fff6ea";
    ctx.beginPath();
    ctx.ellipse(-4.5, 4.2, 5.2, 4.4, -0.2, 0, Math.PI * 2);
    ctx.ellipse(4.5, 4.2, 5.2, 4.4, 0.2, 0, Math.PI * 2);
    ctx.ellipse(0, 4.5, 5.8, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Chấm lông mày trắng nhỏ trên mắt (Shiba eyebrows)
    ctx.fillStyle = "#fff6ea";
    ctx.beginPath();
    ctx.ellipse(-4.0, -4.8, 1.8, 1.0, -0.15, 0, Math.PI * 2);
    ctx.ellipse(4.0, -4.8, 1.8, 1.0, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Vòng cổ đỏ & chuông vàng nhỏ
    ctx.strokeStyle = "#e63946";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 3, 9.5, Math.PI * 0.28, Math.PI * 0.72);
    ctx.stroke();
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.arc(0, 11.8, 2.0, 0, Math.PI * 2);
    ctx.fill();

    // Mũi đen bóng & miệng cười
    ctx.fillStyle = "#2d1a10";
    ctx.beginPath();
    ctx.ellipse(0, 2.0, 2.3, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    ctx.beginPath();
    ctx.arc(-0.7, 1.4, 0.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#4a2c18";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(-1.4, 4.2, 1.4, 0.1, Math.PI * 0.9);
    ctx.arc(1.4, 4.2, 1.4, 0.1, Math.PI * 0.9);
    ctx.stroke();

    // Mắt tròn sáng lanh lợi
    ctx.fillStyle = "#1e130c";
    ctx.beginPath();
    ctx.arc(-3.9, -1.8, 1.9, 0, Math.PI * 2);
    ctx.arc(3.9, -1.8, 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-4.4, -2.4, 0.75, 0, Math.PI * 2);
    ctx.arc(3.4, -2.4, 0.75, 0, Math.PI * 2);
    ctx.fill();

    // Hai bàn chân trước tất trắng kem gối lên ngưỡng cửa
    ctx.fillStyle = "#fff6ea";
    ctx.beginPath();
    ctx.ellipse(-6, 13.5, 4.6, 3.2, 0, 0, Math.PI * 2);
    ctx.ellipse(6, 13.5, 4.6, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d9c5ad";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-7.2, 14.8);
    ctx.lineTo(-7.2, 12.6);
    ctx.moveTo(-4.8, 14.8);
    ctx.lineTo(-4.8, 12.6);
    ctx.moveTo(4.8, 14.8);
    ctx.lineTo(4.8, 12.6);
    ctx.moveTo(7.2, 14.8);
    ctx.lineTo(7.2, 12.6);
    ctx.stroke();

    ctx.restore();

    // Bong bóng sủa khi ngắm mưa
    if (tCycle >= 5 && tCycle < 7.5) {
      drawSpeechBubble(
        dogHeadX,
        dogHeadY - 24,
        readProps().locale === ENGLISH_LOCALE_CODE ? "Woof woof! 🌧️" : "Gâu gâu! 🌧️",
        {
          tailX: dogHeadX,
          tailY: dogHeadY - 12,
          border: "#e09f4a",
          textColor: "#7a3e0c",
        },
      );
    }
  } else {
    // --- CHU TRÌNH DẠO CHƠI, TỚI NẰM CẠNH BẠN NAM & VỀ NHÀ (CHÚ CHÓ 84S) ---
    const dogHomeX = dogHouseX - 44;
    const dogHomeY = height - 40;
    const treeDogX = treeBaseX + 45;
    const meetGuyTreeX = treeBaseX + 22;
    const cottageDogX = cottageX + 8;
    const pettedDogX = dogHouseX - 18;
    const dockDogX = targetDogX;
    const dockDogY = targetDogY;

    /**
     * Các tư thế chuyển tiếp của chó trong chu kỳ sinh hoạt.
     */

    type DogActivityState = "home" | "walking" | "idle" | "being_petted" | "cuddled";

    let dogState: DogActivityState = "home";
    let currDogX = dogHomeX;
    let currDogY = dogHomeY;
    let dogFacingLeft = false;
    let dogBubbleText = "";

    /**
     * Nội suy chuyển tiếp tư thế bằng smoothstep có clamp.
     *
     * @param p - Tiến độ chuyển tiếp từ 0 đến 1.
     * @returns Tiến độ mượt trong khoảng 0 đến 1.
     */
    const pDogEase = (p: number) => {
      const clamped = Math.max(0, Math.min(1, p));
      return clamped * clamped * (3 - 2 * clamped);
    };

    if (!effectiveDay) {
      // BAN ĐÊM TRỜI QUANG: Nằm ngoan bên hiên nhà Ghibli
      dogState = "cuddled";
      currDogX = cottageX - 16;
      currDogY = cottageY + 8;
      if (tCycle >= 20 && tCycle < 23) {
        dogBubbleText = readProps().locale === ENGLISH_LOCALE_CODE ? "Zzz... 💤" : "Khò... 💤";
      }
    } else {
      // BAN NGÀY: Chu trình 84s khám phá vườn, đón chủ ở cây, ngắm nhà, được vuốt ve, ra bến câu
      if (tCycle < 10) {
        // 0 - 10s: Nằm nghỉ trên thảm đỏ chuồng phơi nắng
        dogState = "home";
        currDogX = dogHomeX;
        currDogY = dogHomeY;
        if (tCycle >= 4 && tCycle < 6.5) {
          dogBubbleText =
            readProps().locale === ENGLISH_LOCALE_CODE ? "Woof woof! 🐕" : "Gâu gâu! 🐕";
        }
      } else if (tCycle >= 10 && tCycle < 17) {
        // 10 - 17s: Đứng dậy chạy tung tăng ra phía cây cổ thụ hít hoa cỏ
        dogState = "walking";
        const p = (tCycle - 10) / 7;
        currDogX = dogHomeX + (treeDogX - dogHomeX) * pDogEase(p);
        currDogY = dogHomeY;
        dogFacingLeft = true;
        if (tCycle >= 13 && tCycle < 15.5) {
          dogBubbleText =
            readProps().locale === ENGLISH_LOCALE_CODE ? "Woof woof! 🍃🐾" : "Gâu gâu! 🍃🐾";
        }
      } else if (tCycle >= 17 && tCycle < 24) {
        // 17 - 24s: Nhìn thấy bạn Nam đang ra gốc cây! Chó chạy lại đón bạn Nam
        dogState = "walking";
        const p = (tCycle - 17) / 7;
        currDogX = treeDogX + (meetGuyTreeX - treeDogX) * pDogEase(p);
        currDogY = dogHomeY;
        dogFacingLeft = true;
        if (tCycle >= 19 && tCycle < 22) {
          dogBubbleText =
            readProps().locale === ENGLISH_LOCALE_CODE ? "Woof woof! ❤️" : "Gâu gâu! ❤️";
        }
      } else if (tCycle >= 24 && tCycle < 28) {
        // 24 - 28s: Đứng quấn quýt bên chân bạn Nam ngắm cây cổ thụ
        dogState = "idle";
        currDogX = meetGuyTreeX;
        currDogY = dogHomeY;
        dogFacingLeft = false;
      } else if (tCycle >= 28 && tCycle < 35) {
        // 28 - 35s: Chạy lon ton theo sau bạn Nam sang phía ngôi nhà
        dogState = "walking";
        const p = (tCycle - 28) / 7;
        currDogX = meetGuyTreeX + (cottageDogX - meetGuyTreeX) * pDogEase(p);
        currDogY = dogHomeY;
        dogFacingLeft = false;
        if (tCycle >= 30 && tCycle < 32.5) {
          dogBubbleText =
            readProps().locale === ENGLISH_LOCALE_CODE ? "Woof woof! 🏡" : "Gâu gâu! 🏡";
        }
      } else if (tCycle >= 35 && tCycle < 39) {
        // 35 - 39s: Đứng cạnh bạn Nam ngắm ngôi nhà
        dogState = "idle";
        currDogX = cottageDogX;
        currDogY = dogHomeY;
        dogFacingLeft = true;
      } else if (tCycle >= 39 && tCycle < 46) {
        // 39 - 46s: Được bạn Nam cúi xuống vuốt ve xoa đầu tại chuồng chó!
        dogState = "being_petted";
        currDogX = pettedDogX;
        currDogY = dogHomeY;
        dogFacingLeft = false;
        if (tCycle >= 40 && tCycle < 44.5) {
          dogBubbleText =
            readProps().locale === ENGLISH_LOCALE_CODE
              ? "Woof woof, so happy! 🐕✨"
              : "Gâu gâu thích quá! 🐕✨";
        }
      } else if (tCycle >= 46 && tCycle < 56) {
        // 46 - 56s: Chạy trước ra bờ hồ / bến câu
        dogState = "walking";
        const p = (tCycle - 46) / 10;
        currDogX = pettedDogX + (dockDogX - pettedDogX) * pDogEase(p);
        currDogY = dogHomeY + (dockDogY - dogHomeY) * pDogEase(p);
        dogFacingLeft = true;
        if (tCycle >= 50 && tCycle < 53) {
          dogBubbleText =
            readProps().locale === ENGLISH_LOCALE_CODE
              ? "Off to the pond! 🐾"
              : "Ra bờ hồ thôi! 🐾";
        }
      } else if (tCycle >= 56 && tCycle < 79) {
        // 56 - 79s: Nằm thảnh thơi trên thảm cỏ xanh bên bến câu
        dogState = "cuddled";
        currDogX = dockDogX;
        currDogY = dockDogY;
        if (tCycle >= 66 && tCycle < 69) {
          dogBubbleText =
            readProps().locale === ENGLISH_LOCALE_CODE ? "Woof woof! 🐕" : "Gâu gâu! 🐕";
        } else if (tCycle >= 75 && tCycle < 78) {
          dogBubbleText =
            readProps().locale === ENGLISH_LOCALE_CODE ? "Zzz... 💤" : "Khò khò... 💤";
        }
      } else {
        // 79 - 84s: Đi dạo thong thả về chuồng để lặp lại chu kỳ
        dogState = "walking";
        const p = (tCycle - 79) / 5;
        currDogX = dockDogX + (dogHomeX - dockDogX) * pDogEase(p);
        currDogY = dockDogY + (dogHomeY - dockDogY) * pDogEase(p);
        dogFacingLeft = false;
      }
    }

    // Vẽ tư thế chú chó tương ứng với trạng thái
    if (dogState === "home") {
      // Thảm tròn dệt đỏ nằm phơi nắng
      ctx.save();
      ctx.translate(currDogX, currDogY);
      ctx.scale(1.2, 1.2);

      const breath = Math.sin(time * 2.2) * 1.4;
      const tailWag = Math.sin(time * 6.5) * 0.42;

      ctx.beginPath();
      ctx.ellipse(0, 5, 30, 9, 0, 0, Math.PI * 2);
      ctx.fillStyle = effectiveDay ? "rgba(217, 78, 52, 0.85)" : "rgba(80, 26, 17, 0.85)";
      ctx.fill();
      ctx.strokeStyle = effectiveDay ? "#ffd166" : "#443410";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Đuôi vẫy vui vẻ
      ctx.save();
      ctx.translate(-16, -2);
      ctx.rotate(-0.4 + tailWag);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-11, -6, -17, -3);
      ctx.lineWidth = 4.8;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#e09f4a";
      ctx.stroke();
      ctx.restore();

      // Thân chó nằm dài
      ctx.beginPath();
      ctx.ellipse(0, -3 + breath * 0.5, 18, 10.5 + breath * 0.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#e09f4a";
      ctx.fill();

      // Chân trước và sau
      ctx.beginPath();
      ctx.ellipse(-10, 4, 6.5, 3.5, 0, 0, Math.PI * 2);
      ctx.ellipse(10, 4, 6.5, 3.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#c98836";
      ctx.fill();

      // Đầu chú chó gối đầu thư thái
      ctx.beginPath();
      ctx.arc(14, -10 + breath * 0.4, 9, 0, Math.PI * 2);
      ctx.fillStyle = "#e09f4a";
      ctx.fill();

      // Tai cụp
      ctx.beginPath();
      ctx.ellipse(8, -7, 3.8, 6.2, 0.3, 0, Math.PI * 2);
      ctx.fillStyle = "#b87528";
      ctx.fill();

      // Mõm
      ctx.beginPath();
      ctx.ellipse(19, -8, 5.2, 4, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#faebd7";
      ctx.fill();

      // Mũi
      ctx.beginPath();
      ctx.arc(22, -9.5, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = "#2d1a10";
      ctx.fill();

      // Lưỡi hồng thè nhẹ
      ctx.fillStyle = "#ff758f";
      ctx.beginPath();
      ctx.arc(20.5, -5.5, 1.8, 0, Math.PI);
      ctx.fill();

      // Đôi mắt khép cười híp mí phơi nắng
      ctx.beginPath();
      ctx.arc(15, -12, 2.5, 0.1, Math.PI * 0.9);
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = "#4a2a10";
      ctx.stroke();

      ctx.restore();

      if (dogBubbleText) {
        drawSpeechBubble(currDogX + 18, currDogY - 28, dogBubbleText, {
          tailX: currDogX + 16,
          tailY: currDogY - 14,
          border: "#e09f4a",
          textColor: "#7a3e0c",
        });
      }
    } else if (dogState === "walking") {
      // --- CHÓ ĐANG ĐI BỘ / CHẠY LON TON QUA LẠI ---
      ctx.save();
      ctx.translate(currDogX, currDogY);
      ctx.scale(dogFacingLeft ? -1.2 : 1.2, 1.2);

      const trot = Math.abs(Math.sin(time * 10)) * 2.4;
      const legSwing = Math.sin(time * 10) * 5.5;

      // Thân chó Shiba 2 tông màu (lưng vàng cam + ngực bụng trắng kem)
      ctx.beginPath();
      ctx.ellipse(0, -8 - trot, 17, 10, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#e59a45";
      ctx.fill();

      ctx.fillStyle = "#fff6ea";
      ctx.beginPath();
      ctx.ellipse(3.5, -4.5 - trot, 12.5, 5.2, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Vòng cổ đỏ & chuông vàng
      ctx.strokeStyle = "#e63946";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(9, -15 - trot);
      ctx.lineTo(13, -7 - trot);
      ctx.stroke();
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(13.5, -6.2 - trot, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // 4 chân sải bước kèm tất trắng kem ở bàn chân
      ctx.lineCap = "round";
      const legPairs = [
        { x: 8, dx: legSwing, color: "#d98b36" },
        { x: 11, dx: -legSwing, color: "#e59a45" },
        { x: -8, dx: -legSwing, color: "#d98b36" },
        { x: -11, dx: legSwing, color: "#e59a45" },
      ];
      for (const lp of legPairs) {
        ctx.strokeStyle = lp.color;
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.moveTo(lp.x, -2 - trot);
        ctx.lineTo(lp.x + lp.dx, 4);
        ctx.stroke();
        ctx.fillStyle = "#fff6ea";
        ctx.beginPath();
        ctx.ellipse(lp.x + lp.dx + 0.8, 4.2, 2.5, 1.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Đuôi cuộn đặc trưng của Shiba (chóp trắng)
      ctx.save();
      ctx.translate(-15, -10 - trot);
      ctx.rotate(-0.2 + Math.sin(time * 14) * 0.35);
      ctx.beginPath();
      ctx.arc(-4, -5, 6.2, 0.2, Math.PI * 1.65);
      ctx.lineWidth = 4.6;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#e59a45";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-5, -8, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "#fff6ea";
      ctx.fill();
      ctx.restore();

      // Đầu chú chó ngẩng cao + má trắng + tai tam giác vểnh có vành hồng
      ctx.beginPath();
      ctx.arc(14, -14 - trot, 9, 0, Math.PI * 2);
      ctx.fillStyle = "#e59a45";
      ctx.fill();

      ctx.fillStyle = "#d98b36";
      ctx.beginPath();
      ctx.moveTo(8, -19 - trot);
      ctx.lineTo(10, -27 - trot);
      ctx.lineTo(14.5, -21.5 - trot);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#f4a29e";
      ctx.beginPath();
      ctx.moveTo(9.2, -20 - trot);
      ctx.lineTo(10.4, -24.8 - trot);
      ctx.lineTo(13.2, -21 - trot);
      ctx.closePath();
      ctx.fill();

      // Mõm & má trắng kem
      ctx.fillStyle = "#fff6ea";
      ctx.beginPath();
      ctx.ellipse(18.5, -12.5 - trot, 5.4, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(15, -18.5 - trot, 1.5, 0.9, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Mũi
      ctx.fillStyle = "#2d1a10";
      ctx.beginPath();
      ctx.arc(22, -14 - trot, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Lưỡi hồng thè hớn hở
      ctx.fillStyle = "#ff758f";
      ctx.beginPath();
      ctx.arc(20.5, -10 - trot, 1.8, 0, Math.PI);
      ctx.fill();

      // Mắt tròn lanh lợi
      ctx.fillStyle = "#2d1a10";
      ctx.beginPath();
      ctx.arc(15.2, -16 - trot, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(15.8, -16.5 - trot, 0.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      if (dogBubbleText) {
        drawSpeechBubble(currDogX, currDogY - 32, dogBubbleText, {
          tailX: currDogX + (dogFacingLeft ? -10 : 10),
          tailY: currDogY - 18,
          border: "#e09f4a",
          textColor: "#7a3e0c",
        });
      }
    } else if (dogState === "idle") {
      // --- CHÓ ĐỨNG CẠNH BẠN NAM NGẮM CẢNH (IDLE POSE) ---
      ctx.save();
      ctx.translate(currDogX, currDogY);
      ctx.scale(dogFacingLeft ? -1.2 : 1.2, 1.2);

      const idleBreath = Math.sin(time * 2.5) * 0.8;
      const idleTail = Math.sin(time * 8) * 0.4;

      // Thân chó đứng vững vàng
      ctx.beginPath();
      ctx.ellipse(0, -9 + idleBreath * 0.4, 17, 10 + idleBreath * 0.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#e09f4a";
      ctx.fill();

      // 4 chân đứng vững
      ctx.strokeStyle = "#c98836";
      ctx.lineWidth = 3.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-9, -2);
      ctx.lineTo(-9, 4);
      ctx.moveTo(-6, -2);
      ctx.lineTo(-6, 4);
      ctx.moveTo(8, -2);
      ctx.lineTo(8, 4);
      ctx.moveTo(11, -2);
      ctx.lineTo(11, 4);
      ctx.stroke();

      // Đuôi vẫy vui
      ctx.save();
      ctx.translate(-15, -10 + idleBreath * 0.4);
      ctx.rotate(-0.3 + idleTail);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-9, -10, -15, -7);
      ctx.lineWidth = 4.2;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#e09f4a";
      ctx.stroke();
      ctx.restore();

      // Đầu ngẩng cao
      ctx.beginPath();
      ctx.arc(14, -15 + idleBreath * 0.3, 9, 0, Math.PI * 2);
      ctx.fillStyle = "#e09f4a";
      ctx.fill();

      // Tai vểnh
      ctx.fillStyle = "#b87528";
      ctx.beginPath();
      ctx.ellipse(9, -16 + idleBreath * 0.3, 3.8, 6.2, 0.25, 0, Math.PI * 2);
      ctx.fill();

      // Mõm
      ctx.fillStyle = "#faebd7";
      ctx.beginPath();
      ctx.ellipse(19, -14 + idleBreath * 0.3, 5.2, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Mũi
      ctx.fillStyle = "#2d1a10";
      ctx.beginPath();
      ctx.arc(22, -15 + idleBreath * 0.3, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Lưỡi hồng
      ctx.fillStyle = "#ff758f";
      ctx.beginPath();
      ctx.arc(20.5, -11 + idleBreath * 0.3, 1.8, 0, Math.PI);
      ctx.fill();

      // Mắt
      ctx.fillStyle = "#2d1a10";
      ctx.beginPath();
      ctx.arc(15, -17 + idleBreath * 0.3, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(15.6, -17.5 + idleBreath * 0.3, 0.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      if (dogBubbleText) {
        drawSpeechBubble(currDogX, currDogY - 32, dogBubbleText, {
          tailX: currDogX + (dogFacingLeft ? -10 : 10),
          tailY: currDogY - 18,
          border: "#e09f4a",
          textColor: "#7a3e0c",
        });
      }
    } else if (dogState === "being_petted") {
      // --- CHÓ NGỒI ĐÓN BẠN NAM VUỐT VE (PETTED POSE) ---
      ctx.save();
      ctx.translate(currDogX, currDogY);
      ctx.scale(dogFacingLeft ? -1.2 : 1.2, 1.2);

      const petBreath = Math.sin(time * 3) * 0.8;
      const fastTail = Math.sin(time * 16) * 0.55;

      // Thân chó ngồi nghiêng
      ctx.beginPath();
      ctx.ellipse(-2, -6 + petBreath * 0.4, 15, 11, -0.22, 0, Math.PI * 2);
      ctx.fillStyle = "#e09f4a";
      ctx.fill();

      // Chân sau gập ngồi
      ctx.beginPath();
      ctx.ellipse(-10, 2, 7, 4.5, 0.2, 0, Math.PI * 2);
      ctx.fillStyle = "#c98836";
      ctx.fill();

      // Chân trước chống thẳng
      ctx.strokeStyle = "#c98836";
      ctx.lineWidth = 3.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(6, 5);
      ctx.moveTo(9, 0);
      ctx.lineTo(9, 5);
      ctx.stroke();

      // Đuôi vẫy tít mù phấn khích
      ctx.save();
      ctx.translate(-14, -5);
      ctx.rotate(-0.35 + fastTail);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-10, -10, -16, -6);
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#e09f4a";
      ctx.stroke();
      ctx.restore();

      // Đầu ngửa lên đón tay xoa
      ctx.beginPath();
      ctx.arc(10, -15 + petBreath * 0.3, 9, 0, Math.PI * 2);
      ctx.fillStyle = "#e09f4a";
      ctx.fill();

      // Tai cụp mềm mại
      ctx.beginPath();
      ctx.ellipse(4, -14 + petBreath * 0.3, 3.8, 6.2, 0.4, 0, Math.PI * 2);
      ctx.fillStyle = "#b87528";
      ctx.fill();

      // Mõm
      ctx.fillStyle = "#faebd7";
      ctx.beginPath();
      ctx.ellipse(15, -13 + petBreath * 0.3, 5.2, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Mũi
      ctx.fillStyle = "#2d1a10";
      ctx.beginPath();
      ctx.arc(18, -14.5 + petBreath * 0.3, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Lưỡi hồng thè hớn hở
      ctx.fillStyle = "#ff758f";
      ctx.beginPath();
      ctx.arc(16.5, -10.5 + petBreath * 0.3, 2.0, 0, Math.PI);
      ctx.fill();

      // Mắt cười híp mí sung sướng (^ ‿ ^)
      ctx.beginPath();
      ctx.arc(11, -17 + petBreath * 0.3, 2.5, 0.1, Math.PI * 0.9);
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = "#4a2a10";
      ctx.stroke();

      ctx.restore();

      if (dogBubbleText) {
        drawSpeechBubble(currDogX - 10, currDogY - 32, dogBubbleText, {
          tailX: currDogX,
          tailY: currDogY - 18,
          border: "#e09f4a",
          textColor: "#7a3e0c",
        });
      }
    } else {
      // --- CHÓ NẰM CẠNH BẠN NAM (CUDDLED COZY) ---
      ctx.save();
      ctx.translate(currDogX, currDogY);
      ctx.scale(1.2, 1.2);

      const cuddBreath = Math.sin(time * 2.2) * 1.2;
      const cuddTail = Math.sin(time * 5.5) * 0.35;

      // Đuôi vẫy ngoe nguẩy nhẹ nhàng hạnh phúc
      ctx.save();
      ctx.translate(-16, -2);
      ctx.rotate(-0.25 + cuddTail);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-10, -5, -16, -2);
      ctx.lineWidth = 4.5;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#e09f4a";
      ctx.stroke();
      ctx.restore();

      // Thân chó nằm áp bụng xuống thảm cỏ ấm
      ctx.beginPath();
      ctx.ellipse(0, -3 + cuddBreath * 0.5, 18, 10 + cuddBreath * 0.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#e09f4a";
      ctx.fill();

      // Hai chân trước duỗi thẳng gối cằm lên mép sàn bến
      ctx.beginPath();
      ctx.ellipse(14, 3, 7, 3, 0.1, 0, Math.PI * 2);
      ctx.ellipse(-10, 4, 6.5, 3.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#c98836";
      ctx.fill();

      // Đầu chó tựa cằm gần chân bạn nam
      ctx.beginPath();
      ctx.arc(15, -8 + cuddBreath * 0.4, 9, 0, Math.PI * 2);
      ctx.fillStyle = "#e09f4a";
      ctx.fill();

      // Tai cụp mềm mại
      ctx.beginPath();
      ctx.ellipse(9, -6, 3.8, 6, 0.25, 0, Math.PI * 2);
      ctx.fillStyle = "#b87528";
      ctx.fill();

      // Mõm
      ctx.beginPath();
      ctx.ellipse(20, -6.5, 5.2, 4, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#faebd7";
      ctx.fill();

      // Mũi
      ctx.fillStyle = "#2d1a10";
      ctx.beginPath();
      ctx.arc(23, -8, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Mắt cười híp mí an tâm hạnh phúc (^ ‿ ^)
      ctx.beginPath();
      ctx.arc(16, -10, 2.5, 0.1, Math.PI * 0.9);
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = "#4a2a10";
      ctx.stroke();

      ctx.restore();

      if (dogBubbleText) {
        drawSpeechBubble(currDogX - 6, currDogY - 26, dogBubbleText, {
          tailX: currDogX - 6,
          tailY: currDogY - 12,
          border: "#e09f4a",
          textColor: "#7a3e0c",
        });
      }
    }
  }

  // ----------------------------------------
  // 2. CHÚ MÈO MƯỚP (THE TABBY CAT - BÉO MÚP MÍP, RÕ NÉT)
  // ----------------------------------------
  if (isIndoors) {
    // --- MÈO MƯỚP TRÚ TRONG CHUỒNG HỘP CỦA MÌNH (SỢ ƯỚT / NGẮM MƯA) ---
    const catHeadX = catCondoX + 24;
    const catHeadY = catCondoY - 20;

    ctx.save();
    ctx.translate(catHeadX, catHeadY);
    ctx.scale(0.76, 0.76); // Khớp tỷ lệ 0.72 của lỗ đầu mèo

    // Hai bàn chân trước lông trắng kem (tất trắng) tì lên ngưỡng cửa
    ctx.fillStyle = "#faf6ee";
    ctx.beginPath();
    ctx.ellipse(-6, 8, 4.2, 2.8, 0.08, 0, Math.PI * 2);
    ctx.ellipse(6, 8, 4.2, 2.8, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Kẽ ngón chân nhỏ xinh
    ctx.strokeStyle = "#c2b4a3";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-7.2, 9.2);
    ctx.lineTo(-7.2, 7.2);
    ctx.moveTo(-4.8, 9.2);
    ctx.lineTo(-4.8, 7.2);
    ctx.moveTo(4.8, 9.2);
    ctx.lineTo(4.8, 7.2);
    ctx.moveTo(7.2, 9.2);
    ctx.lineTo(7.2, 7.2);
    ctx.stroke();

    // Đầu mèo mướp (màu xám tro ấm pha nâu vàng)
    const catHeadGrad = ctx.createRadialGradient(-2, -3, 2, 0, 0, 12);
    catHeadGrad.addColorStop(0, "#c2b099");
    catHeadGrad.addColorStop(0.65, "#a69279");
    catHeadGrad.addColorStop(1, "#8a7761");
    ctx.fillStyle = catHeadGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();

    // Mảng lông trắng kem ở phần cằm và mõm
    ctx.fillStyle = "#faf6ee";
    ctx.beginPath();
    ctx.ellipse(0, 4, 6, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tai mèo mướp
    ctx.fillStyle = "#9a866e";
    ctx.beginPath();
    ctx.moveTo(-8.5, -5);
    ctx.lineTo(-7.5, -15.5);
    ctx.lineTo(-2.2, -9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#38281a";
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.fillStyle = "#e59a8c";
    ctx.beginPath();
    ctx.moveTo(-7.2, -6.5);
    ctx.lineTo(-6.5, -13);
    ctx.lineTo(-3.2, -8.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#9a866e";
    ctx.beginPath();
    ctx.moveTo(2.2, -9);
    ctx.lineTo(7.5, -15.5);
    ctx.lineTo(8.5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#38281a";
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.fillStyle = "#e59a8c";
    ctx.beginPath();
    ctx.moveTo(3.2, -8.5);
    ctx.lineTo(6.5, -13);
    ctx.lineTo(7.2, -6.5);
    ctx.closePath();
    ctx.fill();

    // Họa tiết vằn chữ M
    ctx.strokeStyle = "#38281a";
    ctx.fillStyle = "#38281a";
    ctx.lineWidth = 1.3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-5, -6.5);
    ctx.lineTo(-2.8, -2.8);
    ctx.lineTo(0, -6);
    ctx.lineTo(2.8, -2.8);
    ctx.lineTo(5, -6.5);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(0, -10.5);
    ctx.stroke();

    // Sọc vằn má
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-5.5, 0.5);
    ctx.lineTo(-10, -0.2);
    ctx.moveTo(-5, 2.6);
    ctx.lineTo(-9, 3);
    ctx.moveTo(5.5, 0.5);
    ctx.lineTo(10, -0.2);
    ctx.moveTo(5, 2.6);
    ctx.lineTo(9, 3);
    ctx.stroke();

    // Mắt xanh ngọc
    ctx.fillStyle = "#2ec4b6";
    ctx.beginPath();
    ctx.arc(-3.8, -0.6, 2.4, 0, Math.PI * 2);
    ctx.arc(3.8, -0.6, 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#111d28";
    ctx.beginPath();
    ctx.ellipse(-3.8, -0.6, 1.2, 2.0, 0, 0, Math.PI * 2);
    ctx.ellipse(3.8, -0.6, 1.2, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-4.5, -1.4, 0.8, 0, Math.PI * 2);
    ctx.arc(3.1, -1.4, 0.8, 0, Math.PI * 2);
    ctx.fill();

    // Vòng cổ xanh ngọc & chuông vàng cho mèo
    ctx.strokeStyle = "#2ec4b6";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 3.2, 8.8, Math.PI * 0.3, Math.PI * 0.7);
    ctx.stroke();
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.arc(0, 11.4, 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Ria mép mảnh 2 bên má
    ctx.strokeStyle = "#faf6ee";
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(-4.5, 2.8);
    ctx.lineTo(-10.5, 2.0);
    ctx.moveTo(-4.5, 4.2);
    ctx.lineTo(-10.5, 4.8);
    ctx.moveTo(4.5, 2.8);
    ctx.lineTo(10.5, 2.0);
    ctx.moveTo(4.5, 4.2);
    ctx.lineTo(10.5, 4.8);
    ctx.stroke();

    // Mũi
    ctx.fillStyle = "#dc7364";
    ctx.beginPath();
    ctx.moveTo(-1.4, 1.8);
    ctx.lineTo(1.4, 1.8);
    ctx.lineTo(0, 3.1);
    ctx.closePath();
    ctx.fill();

    // Miệng
    ctx.strokeStyle = "#5a4533";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, 3.1);
    ctx.lineTo(0, 4.1);
    ctx.moveTo(0, 4.1);
    ctx.quadraticCurveTo(-1.8, 5.3, -3.2, 4.4);
    ctx.moveTo(0, 4.1);
    ctx.quadraticCurveTo(1.8, 5.3, 3.2, 4.4);
    ctx.stroke();

    // Râu trắng
    ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(-3, 3.2);
    ctx.lineTo(-12.5, 1.8);
    ctx.moveTo(-3, 4.2);
    ctx.lineTo(-11.5, 4.8);
    ctx.moveTo(3, 3.2);
    ctx.lineTo(12.5, 1.8);
    ctx.moveTo(3, 4.2);
    ctx.lineTo(11.5, 4.8);
    ctx.stroke();

    ctx.restore();

    // Bong bóng meo khi trời mưa
    if (tCycle >= 10 && tCycle < 12.5) {
      drawSpeechBubble(
        catHeadX,
        catHeadY - 22,
        readProps().locale === ENGLISH_LOCALE_CODE ? "Meow meow~ ☔" : "Meo meo~ ☔",
        {
          tailX: catHeadX,
          tailY: catHeadY - 12,
          border: "#2ec4b6",
          textColor: "#0f4c5c",
        },
      );
    }
  } else {
    // --- CHU TRÌNH MÈO DẠO CHƠI, ĐI TRÊN RÀO, CÀO CÂY, NGHỊCH LEN & VỀ NHÀ (CHÚ MÈO 84S) ---
    const catHomeX = catCondoX + 24;
    const catHomeY = catCondoY - 76;
    const catGroundY = height - 40;
    const fenceStartX = catCondoX - 35;
    const fenceEndX = cottageX - 15;
    const fenceH = 24;
    const fenceY = groundBaseY - 14;
    const fenceRailY = fenceY - fenceH * 0.82;
    const treeCatX = treeBaseX + 18;
    const yarnCatX = catCondoX - 12;
    const condoFrontX = catCondoX - 8;
    const dockCatX = targetCatX;
    const dockCatY = targetCatY;

    /**
     * Các tư thế chuyển tiếp của mèo trong chu kỳ sinh hoạt.
     */

    type CatActivityState =
      | "home"
      | "walking_on_fence"
      | "scratching_tree"
      | "playing_yarn"
      | "loaf_at_condo"
      | "being_petted"
      | "walking"
      | "watching_fish_dock";

    let catState: CatActivityState = "home";
    let currCatX = catHomeX;
    let currCatY = catHomeY;
    let catFacingLeft = false;
    let catBubbleText = "";

    /**
     * Nội suy chuyển tiếp tư thế bằng smoothstep có clamp.
     *
     * @param p - Tiến độ chuyển tiếp từ 0 đến 1.
     * @returns Tiến độ mượt trong khoảng 0 đến 1.
     */
    const pCatEase = (p: number) => {
      const clamped = Math.max(0, Math.min(1, p));
      return clamped * clamped * (3 - 2 * clamped);
    };

    const isCatWatchingChase =
      thief.active &&
      (thief.state === "alerted" || thief.state === "bitten" || thief.state === "fleeing");

    if (!effectiveDay) {
      // BAN ĐÊM TRỜI QUANG: Mèo nằm loaf trên ban công cat condo ngắm sao / ngắm đom đóm
      catState = "home";
      currCatX = catHomeX;
      currCatY = catHomeY;
      if (tCycle >= 25 && tCycle < 28) {
        catBubbleText =
          readProps().locale === ENGLISH_LOCALE_CODE ? "Meow meow~ 🌟" : "Meo meo~ 🌟";
      }
    } else {
      // BAN NGÀY: Chu trình 84s dạo rào hoa, cào vỏ cây, vờn cuộn len, được vuốt ve, ra bến ngắm cá
      if (tCycle < 10) {
        // 0 - 10s: Loaf trên ban công cat condo ngắm cảnh
        catState = "home";
        currCatX = catHomeX;
        currCatY = catHomeY;
        if (tCycle >= 5 && tCycle < 7.5) {
          catBubbleText =
            readProps().locale === ENGLISH_LOCALE_CODE ? "Meow meow~ 🐱" : "Meo meo~ 🐱";
        }
      } else if (tCycle >= 10 && tCycle < 18) {
        // 10 - 18s: Nhảy xuống đi thăng bằng trên thanh rào gỗ ngập hoa
        catState = "walking_on_fence";
        const p = (tCycle - 10) / 8;
        currCatX = fenceStartX + 5 + (fenceEndX - 10 - (fenceStartX + 5)) * pCatEase(p);
        currCatY = p < 0.2 ? catHomeY + (fenceRailY - catHomeY) * (p / 0.2) : fenceRailY;
        catFacingLeft = false;
        if (tCycle >= 13 && tCycle < 15.5) {
          catBubbleText =
            readProps().locale === ENGLISH_LOCALE_CODE ? "Meow meow~ 🌸" : "Meo meo~ 🌸";
        }
      } else if (tCycle >= 18 && tCycle < 26) {
        // 18 - 26s: Nhảy xuống gốc cây cổ thụ cào móng vào vỏ cây
        catState = "scratching_tree";
        currCatX = treeCatX;
        currCatY = catGroundY;
        catFacingLeft = false; // Mặt hướng vào thân cây
        if (tCycle >= 21 && tCycle < 24) {
          catBubbleText = "Scratch~ 🐾";
        }
      } else if (tCycle >= 26 && tCycle < 36) {
        // 26 - 36s: Vờn và nghịch cuộn len đỏ trước sân
        catState = "playing_yarn";
        const p = Math.min(1, (tCycle - 26) / 2.5);
        currCatX = treeCatX + (yarnCatX - treeCatX) * pCatEase(p);
        currCatY = catGroundY;
        catFacingLeft = true;
        if (tCycle >= 30 && tCycle < 33) {
          catBubbleText =
            readProps().locale === ENGLISH_LOCALE_CODE ? "Meow meow~ 🧶" : "Meo meo~ 🧶";
        }
      } else if (tCycle >= 36 && tCycle < 46) {
        // 36 - 46s: Ngồi trước hiên condo liếm lông rửa mặt
        catState = "loaf_at_condo";
        currCatX = condoFrontX;
        currCatY = catGroundY;
        catFacingLeft = false;
        if (tCycle >= 37 && tCycle < 39.5) {
          catBubbleText = readProps().locale === ENGLISH_LOCALE_CODE ? "Meow~ ✨" : "Meo~ ✨";
        }
      } else if (tCycle >= 46 && tCycle < 53) {
        // 46 - 53s: Được bạn Nam cúi xuống vuốt ve xoa cằm!
        catState = "being_petted";
        currCatX = condoFrontX;
        currCatY = catGroundY;
        catFacingLeft = false;
        if (tCycle >= 48 && tCycle < 51.5) {
          catBubbleText =
            readProps().locale === ENGLISH_LOCALE_CODE ? "Purrr~ meoww 🥰" : "Purrr~ meooo 🥰";
        }
      } else if (tCycle >= 53 && tCycle < 62) {
        // 53 - 62s: Thong thả dạo bước ra mép bến ngắm cá
        catState = "walking";
        const p = (tCycle - 53) / 9;
        currCatX = condoFrontX + (dockCatX - condoFrontX) * pCatEase(p);
        currCatY = p > 0.8 ? catGroundY + (dockCatY - catGroundY) * ((p - 0.8) / 0.2) : catGroundY;
        catFacingLeft = true;
      } else if (tCycle >= 62 && tCycle < 79) {
        // 62 - 79s: Ngồi / nằm loaf bên mép bến ngắm đàn cá koi bơi lượn
        catState = "watching_fish_dock";
        currCatX = dockCatX;
        currCatY = dockCatY;
        catFacingLeft = false;
        if (tCycle >= 69 && tCycle < 72) {
          catBubbleText =
            readProps().locale === ENGLISH_LOCALE_CODE
              ? "So many fish meow~ 🐟"
              : "Cá bơi nhiều ghê meoo~ 🐟";
        } else if (tCycle >= 76 && tCycle < 78.5) {
          catBubbleText = "Zzz... 🐱💤";
        }
      } else {
        // 79 - 84s: Đi dạo thong thả về chuồng condo
        catState = "walking";
        const p = (tCycle - 79) / 5;
        currCatX = dockCatX + (catHomeX - dockCatX) * pCatEase(p);
        currCatY =
          p < 0.2
            ? dockCatY + (catGroundY - dockCatY) * (p / 0.2)
            : p > 0.8
              ? catGroundY + (catHomeY - catGroundY) * ((p - 0.8) / 0.2)
              : catGroundY;
        catFacingLeft = false;
      }
    }

    if (catState === "home") {
      // --- MÈO NẰM TRÊN BAN CÔNG TẦNG TRÊN CAT CONDO ---
      const catBreath = Math.sin(time * 2.8) * 0.9;
      const catTail = Math.sin(time * 3 + 1) * 0.45;

      ctx.save();
      ctx.translate(currCatX, currCatY);
      ctx.scale(0.95, 0.95);

      // Đuôi vằn sọc
      ctx.save();
      ctx.translate(-11, 0);
      ctx.rotate(-0.15 + catTail);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-8, 10, -5, 20);
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#a69279";
      ctx.stroke();

      ctx.lineWidth = 4.2;
      ctx.strokeStyle = "#38281a";
      ctx.beginPath();
      ctx.moveTo(-2, 4);
      ctx.lineTo(-2.2, 5.5);
      ctx.moveTo(-4.5, 9.5);
      ctx.lineTo(-4.8, 11);
      ctx.moveTo(-5.5, 14.5);
      ctx.lineTo(-5.4, 16);
      ctx.moveTo(-5.2, 18.5);
      ctx.lineTo(-5, 20.2);
      ctx.stroke();
      ctx.restore();

      // Thân mèo nằm loaf
      const catBodyGrad = ctx.createRadialGradient(-3, -3, 3, 0, 0, 16);
      catBodyGrad.addColorStop(0, "#c4b29c");
      catBodyGrad.addColorStop(0.65, "#a69279");
      catBodyGrad.addColorStop(1, "#88755f");

      ctx.beginPath();
      ctx.ellipse(0, -3 + catBreath * 0.4, 14.5, 9 + catBreath * 0.4, 0, 0, Math.PI * 2);
      ctx.fillStyle = catBodyGrad;
      ctx.fill();

      ctx.fillStyle = "#faf6ee";
      ctx.beginPath();
      ctx.ellipse(3, 1 + catBreath * 0.3, 7.5, 4.5, -0.15, 0, Math.PI * 2);
      ctx.fill();

      // Sọc vằn lưng
      ctx.strokeStyle = "#38281a";
      ctx.lineWidth = 1.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-8, -9 + catBreath * 0.4);
      ctx.lineTo(-1, -11 + catBreath * 0.4);
      ctx.moveTo(-10, -5 + catBreath * 0.3);
      ctx.quadraticCurveTo(-7, -4, -6, 2);
      ctx.moveTo(-5, -8 + catBreath * 0.4);
      ctx.quadraticCurveTo(-3, -4, -2, 1);
      ctx.moveTo(0, -9 + catBreath * 0.4);
      ctx.quadraticCurveTo(1, -5, 2, -1);
      ctx.stroke();

      // Tất trắng
      ctx.fillStyle = "#faf6ee";
      ctx.beginPath();
      ctx.ellipse(6.5, 3.5, 4.2, 2.5, 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Đầu mèo
      const headX = 11;
      const headY = -8 + catBreath * 0.3;

      ctx.save();
      ctx.translate(headX, headY);

      const catHeadGradOut = ctx.createRadialGradient(-1, -2, 2, 0, 0, 9);
      catHeadGradOut.addColorStop(0, "#c2b099");
      catHeadGradOut.addColorStop(0.7, "#a69279");
      catHeadGradOut.addColorStop(1, "#8a7761");

      ctx.fillStyle = catHeadGradOut;
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#faf6ee";
      ctx.beginPath();
      ctx.ellipse(1.5, 2.5, 4.5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tai
      ctx.fillStyle = "#9a866e";
      ctx.beginPath();
      ctx.moveTo(-6, -4);
      ctx.lineTo(-4.5, -12);
      ctx.lineTo(-1, -7);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#38281a";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = "#e59a8c";
      ctx.beginPath();
      ctx.moveTo(-5, -5);
      ctx.lineTo(-4.2, -10);
      ctx.lineTo(-2, -6.8);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#9a866e";
      ctx.beginPath();
      ctx.moveTo(1.5, -7);
      ctx.lineTo(6, -12);
      ctx.lineTo(6.8, -4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#38281a";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = "#e59a8c";
      ctx.beginPath();
      ctx.moveTo(2.4, -6.8);
      ctx.lineTo(5.2, -10);
      ctx.lineTo(5.8, -5);
      ctx.closePath();
      ctx.fill();

      // Chữ M trán
      ctx.strokeStyle = "#38281a";
      ctx.lineWidth = 1.1;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-3.5, -5);
      ctx.lineTo(-1.8, -2.2);
      ctx.lineTo(0, -4.5);
      ctx.lineTo(1.8, -2.2);
      ctx.lineTo(3.5, -5);
      ctx.stroke();

      if (isCatWatchingChase) {
        ctx.fillStyle = "#2ec4b6";
        ctx.beginPath();
        ctx.arc(-1.8, -0.6, 1.8, 0, Math.PI * 2);
        ctx.arc(3.2, -0.6, 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#111d28";
        ctx.beginPath();
        ctx.arc(-1.8, -0.6, 0.9, 0, Math.PI * 2);
        ctx.arc(3.2, -0.6, 0.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-2.2, -1.1, 0.5, 0, Math.PI * 2);
        ctx.arc(2.8, -1.1, 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(2.2, -0.5, 2.0, 0.15, Math.PI * 0.85);
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = "#38281a";
        ctx.stroke();
      }

      // Mũi
      ctx.fillStyle = "#dc7364";
      ctx.beginPath();
      ctx.moveTo(0.5, 1.6);
      ctx.lineTo(2.5, 1.6);
      ctx.lineTo(1.5, 2.6);
      ctx.closePath();
      ctx.fill();

      // Râu
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(2.5, 2.4);
      ctx.lineTo(9.5, 1.2);
      ctx.moveTo(2.5, 3.2);
      ctx.lineTo(8.5, 3.8);
      ctx.stroke();

      ctx.restore();
      ctx.restore();

      if (isCatWatchingChase) {
        drawSpeechBubble(
          currCatX + 12,
          currCatY - 26,
          readProps().locale === ENGLISH_LOCALE_CODE ? "Meowww? 👀" : "Méooo? 👀",
          {
            tailX: currCatX + 10,
            tailY: currCatY - 14,
            border: "#2ec4b6",
            textColor: "#0f4c5c",
          },
        );
      } else if (catBubbleText) {
        drawSpeechBubble(currCatX + 12, currCatY - 26, catBubbleText, {
          tailX: currCatX + 10,
          tailY: currCatY - 14,
          border: "#2ec4b6",
          textColor: "#0f4c5c",
        });
      }
    } else if (catState === "walking" || catState === "walking_on_fence") {
      // --- MÈO ĐANG ĐI BỘ DUYÊN DÁNG (HOẶC THĂNG BẰNG TRÊN RÀO GỖ) ---
      ctx.save();
      ctx.translate(currCatX, currCatY);
      ctx.scale(catFacingLeft ? -0.92 : 0.92, 0.92);

      const catWalkCycle = Math.sin(time * 8) * 4;
      const catBounce = Math.abs(Math.sin(time * 8)) * 1.5;

      // Đuôi cong chữ S kiêu hãnh
      ctx.save();
      ctx.translate(-11, -7 - catBounce);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-8, -10, -6, -18, -8 + Math.sin(time * 4) * 2, -22);
      ctx.lineWidth = 3.6;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#a69279";
      ctx.stroke();

      ctx.strokeStyle = "#38281a";
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(-4, -6);
      ctx.lineTo(-4.2, -7.5);
      ctx.moveTo(-6, -12);
      ctx.lineTo(-6.2, -13.5);
      ctx.moveTo(-7.5, -18);
      ctx.lineTo(-7.6, -19.5);
      ctx.stroke();
      ctx.restore();

      // Thân mèo múp míp
      const catBodyGrad = ctx.createRadialGradient(-2, -8, 2, 0, -8, 14);
      catBodyGrad.addColorStop(0, "#c4b29c");
      catBodyGrad.addColorStop(0.7, "#a69279");
      catBodyGrad.addColorStop(1, "#88755f");
      ctx.fillStyle = catBodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, -8 - catBounce, 13.5, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sọc vằn lưng
      ctx.strokeStyle = "#38281a";
      ctx.lineWidth = 1.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-6, -14 - catBounce);
      ctx.lineTo(-6, -6 - catBounce);
      ctx.moveTo(-2, -15 - catBounce);
      ctx.lineTo(-2, -5 - catBounce);
      ctx.moveTo(2, -15 - catBounce);
      ctx.lineTo(2, -6 - catBounce);
      ctx.stroke();

      // Bụng trắng
      ctx.fillStyle = "#faf6ee";
      ctx.beginPath();
      ctx.ellipse(1, -4 - catBounce, 6.5, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 4 chân bước điệu nghệ
      ctx.strokeStyle = "#88755f";
      ctx.lineWidth = 3.0;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(6, -3 - catBounce);
      ctx.lineTo(6 + catWalkCycle, 3);
      ctx.moveTo(8, -3 - catBounce);
      ctx.lineTo(8 - catWalkCycle, 3);
      ctx.moveTo(-6, -3 - catBounce);
      ctx.lineTo(-6 - catWalkCycle, 3);
      ctx.moveTo(-8, -3 - catBounce);
      ctx.lineTo(-8 + catWalkCycle, 3);
      ctx.stroke();

      // Tất trắng
      ctx.fillStyle = "#faf6ee";
      ctx.beginPath();
      ctx.ellipse(6 + catWalkCycle, 3, 2.5, 1.8, 0, 0, Math.PI * 2);
      ctx.ellipse(8 - catWalkCycle, 3, 2.5, 1.8, 0, 0, Math.PI * 2);
      ctx.ellipse(-6 - catWalkCycle, 3, 2.5, 1.8, 0, 0, Math.PI * 2);
      ctx.ellipse(-8 + catWalkCycle, 3, 2.5, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Đầu mèo
      const headX = 11;
      const headY = -12 - catBounce;
      ctx.save();
      ctx.translate(headX, headY);
      ctx.fillStyle = "#a69279";
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#faf6ee";
      ctx.beginPath();
      ctx.ellipse(1.5, 2.5, 4.5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#9a866e";
      ctx.beginPath();
      ctx.moveTo(-5, -4);
      ctx.lineTo(-4, -11);
      ctx.lineTo(-1, -7);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(1.5, -7);
      ctx.lineTo(5.5, -11);
      ctx.lineTo(6.5, -4);
      ctx.closePath();
      ctx.fill();

      // Chữ M
      ctx.strokeStyle = "#38281a";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-3, -4);
      ctx.lineTo(-1.5, -1.8);
      ctx.lineTo(0, -3.8);
      ctx.lineTo(1.5, -1.8);
      ctx.lineTo(3, -4);
      ctx.stroke();

      // Mắt xanh ngọc
      ctx.fillStyle = "#2ec4b6";
      ctx.beginPath();
      ctx.arc(2.5, -1, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111d28";
      ctx.beginPath();
      ctx.ellipse(2.5, -1, 0.9, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(2.1, -1.4, 0.5, 0, Math.PI * 2);
      ctx.fill();

      // Mũi
      ctx.fillStyle = "#dc7364";
      ctx.beginPath();
      ctx.arc(2.2, 1.5, 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Râu
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(3, 1.8);
      ctx.lineTo(9, 0.8);
      ctx.moveTo(3, 2.8);
      ctx.lineTo(8.5, 3.8);
      ctx.stroke();

      ctx.restore();
      ctx.restore();

      if (catBubbleText) {
        drawSpeechBubble(currCatX, currCatY - 28, catBubbleText, {
          tailX: currCatX + (catFacingLeft ? -8 : 8),
          tailY: currCatY - 14,
          border: "#2ec4b6",
          textColor: "#0f4c5c",
        });
      }
    } else if (catState === "scratching_tree") {
      // --- MÈO ĐỨNG CÀO MÓNG VÀO VỎ CÂY CỔ THỤ ---
      ctx.save();
      ctx.translate(currCatX, currCatY);
      ctx.scale(catFacingLeft ? -0.95 : 0.95, 0.95);

      const scratchMotion = Math.sin(time * 14) * 2.5;

      // Đuôi ngoe nguẩy thích thú
      ctx.save();
      ctx.translate(-8, -4);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-10, -6, -8, -16, -10 + Math.sin(time * 6) * 2, -20);
      ctx.lineWidth = 3.6;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#a69279";
      ctx.stroke();
      ctx.restore();

      // Chân sau đứng bám chắc đất
      ctx.strokeStyle = "#88755f";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(-4, 4);
      ctx.moveTo(2, 0);
      ctx.lineTo(2, 4);
      ctx.stroke();
      ctx.fillStyle = "#faf6ee";
      ctx.beginPath();
      ctx.ellipse(-4, 4, 2.5, 1.8, 0, 0, Math.PI * 2);
      ctx.ellipse(2, 4, 2.5, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Thân mèo đứng dựng nghiêng về phía cây
      const catBodyGrad = ctx.createRadialGradient(0, -10, 2, 0, -10, 14);
      catBodyGrad.addColorStop(0, "#c4b29c");
      catBodyGrad.addColorStop(0.7, "#a69279");
      catBodyGrad.addColorStop(1, "#88755f");
      ctx.fillStyle = catBodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, -10, 8.5, 14, 0.2, 0, Math.PI * 2);
      ctx.fill();

      // Sọc vằn lưng
      ctx.strokeStyle = "#38281a";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-5, -16);
      ctx.lineTo(-1, -17);
      ctx.moveTo(-6, -11);
      ctx.lineTo(-2, -12);
      ctx.moveTo(-6, -6);
      ctx.lineTo(-2, -7);
      ctx.stroke();

      // Hai chân trước vươn cao cào thân cây
      ctx.strokeStyle = "#88755f";
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(3, -15);
      ctx.lineTo(12, -22 + scratchMotion);
      ctx.moveTo(3, -13);
      ctx.lineTo(12, -19 - scratchMotion);
      ctx.stroke();

      // Bàn chân trước có tất trắng
      ctx.fillStyle = "#faf6ee";
      ctx.beginPath();
      ctx.arc(12, -22 + scratchMotion, 2.2, 0, Math.PI * 2);
      ctx.arc(12, -19 - scratchMotion, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Đầu mèo ngước lên
      const headX = 2;
      const headY = -24;
      ctx.save();
      ctx.translate(headX, headY);
      ctx.fillStyle = "#a69279";
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();

      // Tai mèo
      ctx.fillStyle = "#9a866e";
      ctx.beginPath();
      ctx.moveTo(-5, -4);
      ctx.lineTo(-4, -11);
      ctx.lineTo(-1, -7);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(1.5, -7);
      ctx.lineTo(5.5, -11);
      ctx.lineTo(6.5, -4);
      ctx.closePath();
      ctx.fill();

      // Chữ M
      ctx.strokeStyle = "#38281a";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-3, -4);
      ctx.lineTo(-1.5, -1.8);
      ctx.lineTo(0, -3.8);
      ctx.lineTo(1.5, -1.8);
      ctx.lineTo(3, -4);
      ctx.stroke();

      // Mắt
      ctx.fillStyle = "#2ec4b6";
      ctx.beginPath();
      ctx.arc(2.5, -1, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111d28";
      ctx.beginPath();
      ctx.ellipse(2.5, -1, 0.9, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Mũi
      ctx.fillStyle = "#dc7364";
      ctx.beginPath();
      ctx.arc(2.2, 1.5, 1.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      ctx.restore();

      if (catBubbleText) {
        drawSpeechBubble(currCatX, currCatY - 32, catBubbleText, {
          tailX: currCatX + 8,
          tailY: currCatY - 18,
          border: "#2ec4b6",
          textColor: "#0f4c5c",
        });
      }
    } else if (catState === "playing_yarn") {
      // --- MÈO NGHỊCH CUỘN LEN ĐỎ TRÊN SÂN ---
      ctx.save();
      ctx.translate(currCatX, currCatY);
      ctx.scale(catFacingLeft ? -0.95 : 0.95, 0.95);

      const tapMotion = Math.sin(time * 10) * 3.5;

      // Cuộn len đỏ xinh xắn lăn lăn
      ctx.beginPath();
      ctx.arc(15, 0, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = "#e63946";
      ctx.fill();
      ctx.strokeStyle = "#c1121f";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(15, 0, 3.5, 0.2, Math.PI * 1.5);
      ctx.stroke();

      // Sợi len uốn lượn mềm mại trên cỏ
      ctx.strokeStyle = "#e63946";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(15, 2);
      ctx.quadraticCurveTo(22, -3, 26, 3);
      ctx.stroke();

      // Đuôi mèo ngoe nguẩy tập trung
      ctx.save();
      ctx.translate(-12, -5);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-8, -8, -6, -16, -9 + Math.sin(time * 8) * 2, -18);
      ctx.lineWidth = 3.6;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#a69279";
      ctx.stroke();
      ctx.restore();

      // Thân mèo khom thấp rình mồi
      const catBodyGrad = ctx.createRadialGradient(-2, -6, 2, 0, -6, 14);
      catBodyGrad.addColorStop(0, "#c4b29c");
      catBodyGrad.addColorStop(0.7, "#a69279");
      catBodyGrad.addColorStop(1, "#88755f");
      ctx.fillStyle = catBodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, -6, 13.5, 7.5, 0.05, 0, Math.PI * 2);
      ctx.fill();

      // Sọc vằn
      ctx.strokeStyle = "#38281a";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-5, -12);
      ctx.lineTo(-5, -5);
      ctx.moveTo(-1, -13);
      ctx.lineTo(-1, -4);
      ctx.moveTo(3, -12);
      ctx.lineTo(3, -5);
      ctx.stroke();

      // Chân sau khom
      ctx.strokeStyle = "#88755f";
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(-8, -2);
      ctx.lineTo(-8, 3);
      ctx.moveTo(-5, -2);
      ctx.lineTo(-5, 3);
      // 1 Chân trước chống đất, 1 chân trước giơ lên khều cuộn len
      ctx.moveTo(5, -2);
      ctx.lineTo(5, 3);
      ctx.moveTo(7, -3);
      ctx.lineTo(12, -2 + tapMotion);
      ctx.stroke();

      // Bàn chân trước khều len (tất trắng)
      ctx.fillStyle = "#faf6ee";
      ctx.beginPath();
      ctx.arc(12, -2 + tapMotion, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Đầu mèo chú ý cao độ
      const headX = 10;
      const headY = -10;
      ctx.save();
      ctx.translate(headX, headY);
      ctx.fillStyle = "#a69279";
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();

      // Mõm trắng
      ctx.fillStyle = "#faf6ee";
      ctx.beginPath();
      ctx.ellipse(1.5, 2.5, 4.5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tai
      ctx.fillStyle = "#9a866e";
      ctx.beginPath();
      ctx.moveTo(-5, -4);
      ctx.lineTo(-4, -11);
      ctx.lineTo(-1, -7);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(1.5, -7);
      ctx.lineTo(5.5, -11);
      ctx.lineTo(6.5, -4);
      ctx.closePath();
      ctx.fill();

      // Mắt to tròn mở rộng nhìn cuộn len
      ctx.fillStyle = "#2ec4b6";
      ctx.beginPath();
      ctx.arc(2.5, -1, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111d28";
      ctx.beginPath();
      ctx.arc(2.5, -1, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(2.0, -1.5, 0.6, 0, Math.PI * 2);
      ctx.fill();

      // Mũi
      ctx.fillStyle = "#dc7364";
      ctx.beginPath();
      ctx.arc(2.2, 1.5, 1.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      ctx.restore();

      if (catBubbleText) {
        drawSpeechBubble(currCatX, currCatY - 26, catBubbleText, {
          tailX: currCatX + (catFacingLeft ? -8 : 8),
          tailY: currCatY - 14,
          border: "#2ec4b6",
          textColor: "#0f4c5c",
        });
      }
    } else if (catState === "loaf_at_condo") {
      // --- MÈO NGỒI LIẾM LÔNG RỬA MẶT TRƯỚC CONDO ---
      ctx.save();
      ctx.translate(currCatX, currCatY);
      ctx.scale(catFacingLeft ? -0.92 : 0.92, 0.92);

      const groomPaw = Math.sin(time * 5) * 2.2;

      // Thân mèo ngồi tròn xinh
      const loafGrad = ctx.createRadialGradient(-2, -3, 2, 0, 0, 14);
      loafGrad.addColorStop(0, "#c4b29c");
      loafGrad.addColorStop(0.7, "#a69279");
      loafGrad.addColorStop(1, "#88755f");
      ctx.fillStyle = loafGrad;
      ctx.beginPath();
      ctx.ellipse(0, -3, 13.5, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Đuôi cuộn quanh mình
      ctx.save();
      ctx.translate(-10, 1);
      ctx.rotate(0.2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-6, 6, -3, 12);
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#a69279";
      ctx.stroke();
      ctx.restore();

      // Sọc vằn
      ctx.strokeStyle = "#38281a";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-6, -8);
      ctx.lineTo(-6, -1);
      ctx.moveTo(-2, -9);
      ctx.lineTo(-2, 0);
      ctx.moveTo(2, -9);
      ctx.lineTo(2, 0);
      ctx.stroke();

      // Tất trắng
      ctx.fillStyle = "#faf6ee";
      ctx.beginPath();
      ctx.ellipse(4, 3, 4, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Đầu mèo cúi nhẹ rửa mặt
      ctx.save();
      ctx.translate(9, -7);
      ctx.fillStyle = "#a69279";
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();

      // Chân trước giơ lên rửa mặt
      ctx.strokeStyle = "#88755f";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-2, 4);
      ctx.lineTo(2, -2 + groomPaw);
      ctx.stroke();
      ctx.fillStyle = "#faf6ee";
      ctx.beginPath();
      ctx.arc(2, -2 + groomPaw, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Mắt híp lại thư thái
      ctx.beginPath();
      ctx.arc(2.2, -0.6, 2.0, 0.15, Math.PI * 0.85);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = "#38281a";
      ctx.stroke();

      // Tai
      ctx.fillStyle = "#9a866e";
      ctx.beginPath();
      ctx.moveTo(-5, -3);
      ctx.lineTo(-3.8, -10);
      ctx.lineTo(-1, -6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(1.5, -6);
      ctx.lineTo(5, -10);
      ctx.lineTo(6, -3);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
      ctx.restore();

      if (catBubbleText) {
        drawSpeechBubble(currCatX + 10, currCatY - 24, catBubbleText, {
          tailX: currCatX + 8,
          tailY: currCatY - 10,
          border: "#2ec4b6",
          textColor: "#0f4c5c",
        });
      }
    } else if (catState === "being_petted") {
      // --- MÈO ƯỠN LƯNG HƯỞNG THỤ BẠN NAM VUỐT VE ---
      ctx.save();
      ctx.translate(currCatX, currCatY);
      ctx.scale(catFacingLeft ? -0.92 : 0.92, 0.92);

      const archBack = Math.sin(time * 6) * 1.5;

      // Đuôi dựng đứng vểnh móc câu sung sướng
      ctx.save();
      ctx.translate(-11, -8 + archBack);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-4, -14, 0, -22);
      ctx.quadraticCurveTo(3, -25, 6, -21);
      ctx.lineWidth = 3.6;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#a69279";
      ctx.stroke();
      ctx.restore();

      // Thân mèo ưỡn cong lên
      const catBodyGrad = ctx.createRadialGradient(-2, -8 + archBack, 2, 0, -8 + archBack, 14);
      catBodyGrad.addColorStop(0, "#c4b29c");
      catBodyGrad.addColorStop(0.7, "#a69279");
      catBodyGrad.addColorStop(1, "#88755f");
      ctx.fillStyle = catBodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, -8 + archBack, 13.5, 8.5, -0.15, 0, Math.PI * 2);
      ctx.fill();

      // Sọc vằn lưng
      ctx.strokeStyle = "#38281a";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-6, -15 + archBack);
      ctx.lineTo(-6, -6 + archBack);
      ctx.moveTo(-2, -16 + archBack);
      ctx.lineTo(-2, -5 + archBack);
      ctx.moveTo(2, -15 + archBack);
      ctx.lineTo(2, -6 + archBack);
      ctx.stroke();

      // 4 chân đứng vững
      ctx.strokeStyle = "#88755f";
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(-7, -2);
      ctx.lineTo(-7, 3);
      ctx.moveTo(-4, -2);
      ctx.lineTo(-4, 3);
      ctx.moveTo(5, -2);
      ctx.lineTo(5, 3);
      ctx.moveTo(8, -2);
      ctx.lineTo(8, 3);
      ctx.stroke();

      // Đầu mèo ngửa lên dụi vào tay bạn Nam
      const headX = 11;
      const headY = -14 + archBack;
      ctx.save();
      ctx.translate(headX, headY);
      ctx.fillStyle = "#a69279";
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();

      // Tai cụp sung sướng
      ctx.fillStyle = "#9a866e";
      ctx.beginPath();
      ctx.moveTo(-5, -3);
      ctx.lineTo(-3, -9);
      ctx.lineTo(0, -6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(1.5, -6);
      ctx.lineTo(5, -9);
      ctx.lineTo(6, -2);
      ctx.closePath();
      ctx.fill();

      // Mắt nhắm tít cười tít (^ ‿ ^)
      ctx.beginPath();
      ctx.arc(2.2, -0.6, 2.2, 0.15, Math.PI * 0.85);
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = "#38281a";
      ctx.stroke();

      // Má ửng hồng phớt
      ctx.fillStyle = "rgba(255, 120, 150, 0.35)";
      ctx.beginPath();
      ctx.ellipse(3.2, 1.2, 2.2, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      ctx.restore();

      if (catBubbleText) {
        drawSpeechBubble(currCatX + 16, currCatY - 30, catBubbleText, {
          tailX: currCatX + 10,
          tailY: currCatY - 16,
          border: "#2ec4b6",
          textColor: "#0f4c5c",
        });
      }
    } else {
      // --- MÈO NẰM / NGỒI LOAF BÊN MÉP BẾN GỖ NGẮM CÁ KOI ---
      ctx.save();
      ctx.translate(currCatX, currCatY);
      ctx.scale(0.92, 0.92); // Mặt quay sang phải nhìn xuống hồ cá

      const cuddCatBreath = Math.sin(time * 3.2) * 0.7;
      const cuddCatTail = Math.sin(time * 2.8) * 0.35;

      // Đuôi cuộn tròn thả nhẹ bên mép ván
      ctx.save();
      ctx.translate(-10, 1);
      ctx.rotate(0.3 + cuddCatTail);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-6, 6, -3, 12);
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#a69279";
      ctx.stroke();

      ctx.strokeStyle = "#38281a";
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(-3, 10);
      ctx.lineTo(-3, 12);
      ctx.stroke();
      ctx.restore();

      // Thân loaf
      const loafGrad = ctx.createRadialGradient(-2, -3, 2, 0, 0, 14);
      loafGrad.addColorStop(0, "#c4b29c");
      loafGrad.addColorStop(0.7, "#a69279");
      loafGrad.addColorStop(1, "#88755f");
      ctx.fillStyle = loafGrad;
      ctx.beginPath();
      ctx.ellipse(0, -2 + cuddCatBreath * 0.4, 13.5, 8.5 + cuddCatBreath * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sọc vằn lưng
      ctx.strokeStyle = "#38281a";
      ctx.lineWidth = 1.3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-7, -7 + cuddCatBreath * 0.3);
      ctx.lineTo(-7, 0);
      ctx.moveTo(-3, -8 + cuddCatBreath * 0.3);
      ctx.lineTo(-3, 1);
      ctx.moveTo(1, -8 + cuddCatBreath * 0.3);
      ctx.lineTo(1, 0);
      ctx.stroke();

      // Tất trắng
      ctx.fillStyle = "#faf6ee";
      ctx.beginPath();
      ctx.ellipse(5, 3.5, 4, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Đầu mèo ngước nhìn xuống nước ngắm cá
      ctx.save();
      ctx.translate(9, -6 + cuddCatBreath * 0.3);
      ctx.fillStyle = "#a69279";
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#faf6ee";
      ctx.beginPath();
      ctx.ellipse(1.5, 2.5, 4.2, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#9a866e";
      ctx.beginPath();
      ctx.moveTo(-5, -3);
      ctx.lineTo(-3.8, -10);
      ctx.lineTo(-1, -6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(1.5, -6);
      ctx.lineTo(5, -10);
      ctx.lineTo(6, -3);
      ctx.closePath();
      ctx.fill();

      // Chữ M
      ctx.strokeStyle = "#38281a";
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-3, -3.5);
      ctx.lineTo(-1.5, -1.5);
      ctx.lineTo(0, -3.2);
      ctx.lineTo(1.5, -1.5);
      ctx.lineTo(3, -3.5);
      ctx.stroke();

      // Mắt mở tròn tò mò ngắm cá bơi
      ctx.fillStyle = "#2ec4b6";
      ctx.beginPath();
      ctx.arc(2.2, -0.6, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111d28";
      ctx.beginPath();
      ctx.arc(2.2, -0.6, 1.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(1.8, -1.0, 0.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#dc7364";
      ctx.beginPath();
      ctx.arc(1.8, 1.5, 1.1, 0, Math.PI * 2);
      ctx.fill();

      // Râu
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(2.5, 1.8);
      ctx.lineTo(8.5, 0.8);
      ctx.moveTo(2.5, 2.8);
      ctx.lineTo(8, 3.8);
      ctx.stroke();

      ctx.restore();
      ctx.restore();

      if (catBubbleText) {
        drawSpeechBubble(currCatX + 10, currCatY - 22, catBubbleText, {
          tailX: currCatX + 8,
          tailY: currCatY - 10,
          border: "#2ec4b6",
          textColor: "#0f4c5c",
        });
      }
    }
  }
}
