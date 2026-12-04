import { getSystemCalendarDate } from "@/shares/lib/system-date";
import { ENGLISH_LOCALE_CODE } from "@/shares/constants/locale";
import { drawAncientTree } from "./ancient-tree";
import { drawAngler } from "./angler";
import { drawPets } from "./pets";
import { DEFAULT_TIMEZONE } from "@/shares/constants/locale";
import { SCENE_CONFIG } from "../../constants/scene-config";
import type { WeatherCanvasProps } from "../../types/scene.types";
import { getTimezoneClockMinutes, parseClockMinutes } from "../weather-detection";
import { calculateAstronomicalMoonPhase } from "../../store/weather-store";
import { drawBirdsAndButterflies } from "./ambient-creatures";
import { drawFarHillsAndClouds } from "./far-landscape";
import { drawMidgroundGarden } from "./midground-props";
import { createRandomSceneDirector } from "./random-events";
import { createSceneClock } from "./scene-clock";
import { getSceneQuality } from "./scene-quality";
import { createCottagePainter } from "./cottage";
import { getSceneLayout } from "./scene-layout";

/**
 * Giọt mưa với vị trí CSS, vận tốc tham chiếu và độ mờ.
 */
interface RainDrop {
  x: number;
  y: number;
  length: number;
  speed: number;
  opacity: number;
}

/**
 * Vòng nước lan sau khi giọt mưa chạm sân.
 */

interface Splash {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  opacity: number;
}

/**
 * Giọt nước rơi từ tán cây, có gia tốc và tuổi thọ.
 */

interface Drip {
  x: number;
  y: number;
  speedY: number;
  alpha: number;
}

/**
 * Lá rụng có vận tốc, góc xoay và màu cố định trong vòng đời.
 */

interface Leaf {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  rotation: number;
  rotSpeed: number;
  color: string;
}

/**
 * Đom đóm với pha phát sáng riêng.
 */

interface Firefly {
  x: number;
  y: number;
  radius: number;
  baseAlpha: number;
  phase: number;
  speedX: number;
  speedY: number;
}

/**
 * Ngôi sao có pha nhấp nháy và màu cố định.
 */

interface Star {
  x: number;
  y: number;
  size: number;
  baseAlpha: number;
  twinkleSpeed: number;
  twinklePhase: number;
  color: string;
  hasSpike?: boolean;
}

/**
 * Trạng thái sao băng đang bay và mờ dần.
 */

interface ShootingStar {
  x: number;
  y: number;
  length: number;
  speed: number;
  angle: number;
  alpha: number;
}

/**
 * Cụm sương phân lớp trước/sau để tạo chiều sâu.
 */

interface FogPuff {
  x: number;
  y: number;
  radiusX: number;
  radiusY: number;
  speedX: number;
  baseAlpha: number;
  phase: number;
  layer: "back" | "mid" | "front";
}

/**
 * Hạt sương nhỏ trôi theo gió.
 */

interface MistParticle {
  x: number;
  y: number;
  radius: number;
  speedX: number;
  speedY: number;
  alpha: number;
  phase: number;
}

/**
 * Vệt gió có vận tốc và độ mờ riêng.
 */

interface WindStream {
  x: number;
  y: number;
  length: number;
  speed: number;
  alpha: number;
}

/**
 * Hạt khói bếp được tái sử dụng thay vì cấp phát liên tục.
 */

interface SmokePuff {
  x: number;
  y: number;
  size: number;
  alpha: number;
  speedX: number;
  speedY: number;
}

/**
 * Một nhánh của đường sét trong hệ tọa độ CSS.
 */

interface LightningSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
}

/**
 * Tập nhánh sét và độ mờ giảm theo thời gian.
 */

interface LightningBolt {
  segments: LightningSegment[];
  alpha: number;
}

/**
 * Trạng thái khách đêm và phản ứng của chó giữ nhà.
 */

interface Thief {
  active: boolean;
  state: "sneaking" | "alerted" | "bitten" | "fleeing";
  x: number;
  y: number;
  speed: number;
  bubbleText: string;
  timer: number;
}

/**
 * Tạo mạng lưới tia sét phân nhánh ziczac tự nhiên
 */

/**
 * Tạo một cây nhánh sét ngẫu nhiên trong phạm vi bầu trời.
 *
 * @param startX - Điểm bắt đầu ngang.
 * @param startY - Điểm bắt đầu dọc.
 * @param targetY - Mặt đất kết thúc.
 * @returns Danh sách đoạn sét có độ dày tương ứng.
 */
function createLightningTree(startX: number, startY: number, targetY: number): LightningSegment[] {
  const segments: LightningSegment[] = [];

  /**
   * Sinh nhánh con có giới hạn độ sâu để tránh đệ quy vô hạn.
   *
   * @param x - Gốc ngang.
   * @param y - Gốc dọc.
   * @param angle - Góc hướng của nhánh.
   * @param length - Chiều dài còn lại.
   * @param branchWidth - Độ dày nét vẽ.
   * @param depth - Độ sâu đệ quy hiện tại.
   */
  function generateBranch(
    x: number,
    y: number,
    angle: number,
    length: number,
    branchWidth: number,
    depth: number,
  ) {
    if (depth > 4 || length < 12) return;

    let currX = x;
    let currY = y;
    const steps = Math.max(3, Math.floor(length / 22));

    for (let s = 0; s < steps; s++) {
      const stepLen = length / steps;
      const jitter = (Math.random() - 0.5) * 0.7;
      const branchAngle = angle + jitter;
      const nextX = currX + Math.sin(branchAngle) * stepLen;
      const nextY = currY + Math.cos(branchAngle) * stepLen;

      segments.push({
        x1: currX,
        y1: currY,
        x2: nextX,
        y2: nextY,
        width: Math.max(1, branchWidth),
      });

      if (Math.random() < 0.38 && depth < 3) {
        const forkDirection = Math.random() > 0.5 ? 1 : -1;
        const forkAngle = branchAngle + forkDirection * (0.45 + Math.random() * 0.4);
        generateBranch(nextX, nextY, forkAngle, stepLen * 3.2, branchWidth * 0.6, depth + 1);
      }

      currX = nextX;
      currY = nextY;
      if (currY >= targetY) break;
    }
  }

  generateBranch(startX, startY, (Math.random() - 0.5) * 0.35, targetY - startY, 4.0, 0);
  return segments;
}

/**
 * Vẽ mặt trăng theo pha thiên văn học (Moon Phase Terminator):
 * Tự động tạo hình Trăng rằm tròn vành vạnh (Full Moon), Trăng bán nguyệt (Quarter), hoặc Trăng lưỡi liềm (Crescent)
 * khớp chính xác với ngày âm lịch/dương lịch thực tế.
 */

/**
 * Vẽ mặt trăng và vùng chiếu sáng theo pha đã chuẩn hóa.
 *
 * @param ctx - Ngữ cảnh vẽ.
 * @param moonX - Tâm ngang.
 * @param moonY - Tâm dọc.
 * @param radius - Bán kính CSS.
 * @param moonPhase - Pha trăng trong khoảng 0 đến 1.
 */
function drawRealisticMoon(
  ctx: CanvasRenderingContext2D,
  moonX: number,
  moonY: number,
  radius: number,
  moonPhase: number,
) {
  const phase = ((moonPhase % 1) + 1) % 1;
  const illumination = (1 - Math.cos(phase * Math.PI * 2)) / 2;

  // 1. Quầng sáng hào quang mặt trăng (Halo)
  const haloRadius = radius * (2.2 + illumination * 2.8);
  const moonHalo = ctx.createRadialGradient(moonX, moonY, radius * 0.3, moonX, moonY, haloRadius);
  moonHalo.addColorStop(0, `rgba(225, 240, 255, ${0.32 * (0.2 + illumination * 0.8)})`);
  moonHalo.addColorStop(0.35, `rgba(190, 220, 255, ${0.1 * (0.2 + illumination * 0.8)})`);
  moonHalo.addColorStop(1, "rgba(180, 205, 245, 0)");

  ctx.fillStyle = moonHalo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, haloRadius, 0, Math.PI * 2);
  ctx.fill();

  // 2. Thân đĩa mặt trăng tối (Bóng mờ mặt trăng)
  ctx.beginPath();
  ctx.arc(moonX, moonY, radius, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(16, 24, 42, 0.78)";
  ctx.fill();

  // Trăng non (New Moon) tối mờ
  if (illumination < 0.02) {
    return;
  }

  // 3. Vẽ phần được chiếu sáng theo thuật toán Terminator thiên văn
  ctx.save();
  ctx.beginPath();
  ctx.arc(moonX, moonY, radius, 0, Math.PI * 2);
  ctx.clip();

  ctx.translate(moonX, moonY);

  ctx.beginPath();
  // phase <= 0.5: Trăng mọc phía bên phải (Waxing)
  // phase > 0.5: Trăng mọc phía bên trái (Waning)
  const isWaxing = phase <= 0.5;
  ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2, !isWaxing);

  const cosPhase = Math.cos(phase * Math.PI * 2);
  const ellipseRadiusX = Math.abs(radius * cosPhase);

  if (typeof ctx.ellipse === "function") {
    ctx.ellipse(
      0,
      0,
      Math.max(ellipseRadiusX, 0.1),
      radius,
      0,
      Math.PI / 2,
      -Math.PI / 2,
      cosPhase < 0,
    );
  } else {
    ctx.lineTo(0, -radius);
  }
  ctx.closePath();

  ctx.fillStyle = "rgba(252, 253, 255, 0.98)";
  ctx.shadowColor = "rgba(215, 238, 255, 0.95)";
  ctx.shadowBlur = radius * (0.8 + illumination * 0.6);
  ctx.fill();
  ctx.shadowBlur = 0;

  // 4. Các vết đốm bề mặt mặt trăng (Craters / Maria)
  if (illumination > 0.12) {
    ctx.fillStyle = "rgba(175, 198, 225, 0.22)";
    ctx.beginPath();
    ctx.arc(-radius * 0.22, -radius * 0.2, radius * 0.2, 0, Math.PI * 2);
    ctx.arc(radius * 0.26, -radius * 0.14, radius * 0.18, 0, Math.PI * 2);
    ctx.arc(-radius * 0.1, radius * 0.28, radius * 0.25, 0, Math.PI * 2);
    ctx.arc(radius * 0.28, radius * 0.22, radius * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Khởi tạo renderer cảnh vườn, độc lập vòng đời React và chỉ vẽ trong container.
 *
 * @param canvas - Canvas phủ viewport phía sau nội dung, không chiếm chỗ trong layout.
 * @param readProps - Đọc snapshot mới nhất mà không reset nhân vật khi gió/nhiệt độ đổi.
 * @returns Bộ vẽ lại và giải phóng mọi tài nguyên khi unmount.
 */
export function startWeatherScene(canvas: HTMLCanvasElement, readProps: () => WeatherCanvasProps) {
  const { effect, isDay = true, rainIntensity = "medium", quality = "auto" } = readProps();
  const activeEffect = effect === "auto" ? (isDay ? "sunny" : "night") : effect;
  const effectiveNight = activeEffect === "night" || !isDay;
  const effectiveDay = !effectiveNight;
  const ctx = canvas.getContext("2d");
  if (!ctx)
    return {
      /** Không có context để vẽ lại. */ invalidate: () => {},
      /** Không có tài nguyên để hủy. */ dispose: () => {},
    };

  let width = (canvas.width = canvas.clientWidth);
  let height = (canvas.height = canvas.clientHeight);

  let { dpr, density } = getSceneQuality(width, height, window.devicePixelRatio, quality);
  const motionMedia = window.matchMedia(SCENE_CONFIG.reducedMotionQuery);
  let reducedMotion = motionMedia.matches;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);

  const paintCottage = createCottagePainter(effectiveDay, dpr, 155);

  // ==========================================
  // 1. Cấu hình hạt & đối tượng thiên nhiên
  // ==========================================
  const isStormMode = activeEffect === "storm";
  const isRainMode = activeEffect === "rain" || isStormMode;
  const isFogMode = activeEffect === "fog";

  // Mưa rơi
  const baseDropCount = isStormMode
    ? 320
    : rainIntensity === "light"
      ? 110
      : rainIntensity === "medium"
        ? 280
        : 540;

  const rainDrops: RainDrop[] = Array.from({ length: Math.round(baseDropCount * density) }, () => ({
    x: Math.random() * (width + 500) - 250,
    y: Math.random() * height,
    length: isStormMode
      ? 26 + Math.random() * 22
      : rainIntensity === "light"
        ? 8 + Math.random() * 8
        : rainIntensity === "medium"
          ? 14 + Math.random() * 12
          : 22 + Math.random() * 18,
    speed: isStormMode
      ? 25 + Math.random() * 14
      : rainIntensity === "light"
        ? 9 + Math.random() * 4
        : rainIntensity === "medium"
          ? 15 + Math.random() * 7
          : 22 + Math.random() * 10,
    opacity: isStormMode
      ? 0.45 + Math.random() * 0.45
      : rainIntensity === "light"
        ? 0.22 + Math.random() * 0.28
        : 0.35 + Math.random() * 0.45,
  }));

  const splashes: Splash[] = [];
  const drips: Drip[] = [];
  const activeBolts: LightningBolt[] = [];

  // Khói ống khói ngôi nhà
  const chimneySmoke: SmokePuff[] = Array.from({ length: 10 }, () => ({
    x: 0,
    y: 0,
    size: 3 + Math.random() * 3.5,
    alpha: Math.random() * 0.5,
    speedX: 0.2 + Math.random() * 0.3,
    speedY: 0.5 + Math.random() * 0.4,
  }));

  // Ngàn sao cho đêm sao
  const stars: Star[] = Array.from({ length: 160 }, () => {
    const isMajor = Math.random() < 0.1;
    const colorRoll = Math.random();
    const color =
      colorRoll < 0.6
        ? "rgba(250, 252, 255,"
        : colorRoll < 0.85
          ? "rgba(200, 230, 255,"
          : "rgba(255, 242, 210,";

    return {
      x: Math.random() * width,
      y: Math.random() * (height * 0.75),
      size: isMajor ? 1.8 + Math.random() * 1.3 : 0.7 + Math.random() * 1.1,
      baseAlpha: 0.35 + Math.random() * 0.6,
      twinkleSpeed: 1.2 + Math.random() * 3.2,
      twinklePhase: Math.random() * Math.PI * 2,
      color,
      hasSpike: isMajor,
    };
  });

  let shootingStarTimer = 0;
  let currentShootingStar: ShootingStar | null = null;

  // Sương mù đa tầng
  const fogPuffs: FogPuff[] = Array.from({ length: 34 }, (_, i) => {
    const layer: "back" | "mid" | "front" = i < 11 ? "back" : i < 22 ? "mid" : "front";
    const speedX =
      layer === "back"
        ? 0.25 + Math.random() * 0.35
        : layer === "mid"
          ? 0.45 + Math.random() * 0.45
          : 0.65 + Math.random() * 0.55;
    const radiusX =
      layer === "front"
        ? 360 + Math.random() * 260
        : layer === "mid"
          ? 280 + Math.random() * 220
          : 220 + Math.random() * 180;
    const radiusY = radiusX * (0.35 + Math.random() * 0.2);
    const baseAlpha =
      layer === "front"
        ? 0.13 + Math.random() * 0.08
        : layer === "mid"
          ? 0.16 + Math.random() * 0.1
          : 0.19 + Math.random() * 0.12;

    return {
      x: Math.random() * (width + 600) - 300,
      y:
        layer === "front"
          ? height * 0.42 + Math.random() * (height * 0.55)
          : layer === "mid"
            ? height * 0.25 + Math.random() * (height * 0.55)
            : height * 0.1 + Math.random() * (height * 0.5),
      radiusX,
      radiusY,
      speedX,
      baseAlpha,
      phase: Math.random() * Math.PI * 2,
      layer,
    };
  });

  const mistParticles: MistParticle[] = Array.from({ length: 55 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    radius: 2.5 + Math.random() * 4.5,
    speedX: 0.35 + Math.random() * 0.75,
    speedY: (Math.random() - 0.5) * 0.2,
    alpha: 0.12 + Math.random() * 0.22,
    phase: Math.random() * Math.PI * 2,
  }));

  // Lá rụng bay theo gió
  const leafCount = isStormMode ? 55 : 32;
  const leaves: Leaf[] = Array.from({ length: leafCount }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: 4 + Math.random() * 5,
    speedX: isStormMode ? 3.5 + Math.random() * 5.5 : 1.4 + Math.random() * 2.8,
    speedY: isStormMode ? 1.2 + Math.random() * 3.0 : 0.8 + Math.random() * 1.6,
    rotation: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * (isStormMode ? 0.25 : 0.09),
    color: isStormMode
      ? Math.random() > 0.4
        ? "rgba(60, 95, 65, 0.85)"
        : "rgba(90, 75, 55, 0.85)"
      : effectiveDay
        ? activeEffect === "sunny"
          ? Math.random() > 0.4
            ? "rgba(235, 175, 75, 0.85)"
            : "rgba(120, 195, 85, 0.85)"
          : "rgba(95, 175, 105, 0.8)"
        : "rgba(55, 105, 75, 0.7)",
  }));

  // Đom đóm đêm
  const fireflies: Firefly[] = Array.from({ length: 28 }, () => ({
    x: width * 0.18 + (Math.random() - 0.5) * 280,
    y: height * 0.65 + (Math.random() - 0.5) * 240,
    radius: 1.2 + Math.random() * 1.8,
    baseAlpha: 0.3 + Math.random() * 0.6,
    phase: Math.random() * Math.PI * 2,
    speedX: (Math.random() - 0.5) * 0.4,
    speedY: (Math.random() - 0.5) * 0.3,
  }));

  // Làn gió lướt qua
  const windStreams: WindStream[] = Array.from({ length: isStormMode ? 14 : 7 }, () => ({
    x: -Math.random() * 400,
    y: Math.random() * height * 0.85,
    length: isStormMode ? 160 + Math.random() * 260 : 90 + Math.random() * 180,
    speed: isStormMode ? 8 + Math.random() * 12 : 4 + Math.random() * 6,
    alpha: isStormMode ? 0.08 + Math.random() * 0.12 : 0.04 + Math.random() * 0.08,
  }));

  // ==========================================
  // KỊCH BẢN BAN ĐÊM: ÔNG ĂN TRỘM VÀ CHÚ CHÓ GIỮ NHÀ
  // ==========================================
  const thief: Thief = {
    active: false,
    state: "sneaking",
    x: -50,
    y: 0,
    speed: 1.2,
    bubbleText: "",
    timer: 0,
  };

  let thiefCooldown = 4.0; // Xuất hiện lần đầu sau 4s khi vào ban đêm

  let animationFrameId = 0;
  let time = 0;
  const randomDirector = createRandomSceneDirector();
  let lightningTimer = isStormMode ? 3.0 : 0;
  let lightningOpacity = 0;

  /** Đồng bộ backing buffer khi kích thước container hoặc DPR thay đổi. */
  const handleResize = () => {
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    ({ dpr, density } = getSceneQuality(width, height, window.devicePixelRatio, quality));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    invalidate();
  };
  const resizeObserver = new ResizeObserver(handleResize);
  resizeObserver.observe(canvas);
  window.addEventListener("resize", handleResize);

  // Click vào góc dưới màn hình có thể kích hoạt ăn trộm ngay (Easter egg)

  /**
   * Kích hoạt khách đêm khi thao tác nằm trong dải sân.
   *
   * @param e - Sự kiện chuột trong canvas.
   */
  const handleCanvasClick = (e: MouseEvent) => {
    if (effectiveNight && !thief.active && e.clientY > canvas.clientHeight * 0.6) {
      thief.active = true;
      thief.state = "sneaking";
      const clickTreeBaseX = Math.max(width * 0.14, 115);
      thief.x = Math.max(clickTreeBaseX - 30, 20);
      thief.bubbleText = readProps().locale === ENGLISH_LOCALE_CODE ? "Shh... 🤫" : "Suỵt... 🤫";
      thief.timer = 0;
    }
  };

  canvas.addEventListener("click", handleCanvasClick);

  /**
   * Tạo chớp đơn cường độ thấp và báo tín hiệu âm thanh đã cho phép.
   */
  const triggerLightning = () => {
    lightningOpacity = 0.12;
    const startX = width * 0.2 + Math.random() * (width * 0.6);
    const startY = 8;
    const targetY = height * 0.72 + Math.random() * (height * 0.2);

    const boltSegments = createLightningTree(startX, startY, targetY);
    activeBolts.push({
      segments: boltSegments,
      alpha: 1.0,
    });

    readProps().onThunderStrike?.();
  };

  /**
   * Vẽ màn sương theo lớp với alpha chuyển tiếp xuống mặt đất.
   *
   * @param layerIdx - Thứ tự lớp.
   * @param baseY - Đường nền của sương.
   * @param waveHeight - Biên độ sóng.
   * @param speed - Tốc độ pha theo giây.
   * @param alpha - Độ mờ tối đa.
   */
  const drawGroundMist = (
    layerIdx: number,
    baseY: number,
    waveHeight: number,
    speed: number,
    alpha: number,
  ) => {
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 35) {
      const wave =
        Math.sin(time * speed + x * 0.0035 + layerIdx * 1.6) * waveHeight +
        Math.sin(time * speed * 1.5 - x * 0.006) * (waveHeight * 0.45);
      ctx.lineTo(x, baseY + wave);
    }
    ctx.lineTo(width, height);
    ctx.closePath();

    const mistGrad = ctx.createLinearGradient(0, baseY - waveHeight, 0, height);
    const colorPrefix = effectiveNight ? "32, 45, 65" : "228, 238, 246";
    mistGrad.addColorStop(0, `rgba(${colorPrefix}, 0)`);
    mistGrad.addColorStop(0.45, `rgba(${colorPrefix}, ${alpha * 0.55})`);
    mistGrad.addColorStop(1, `rgba(${colorPrefix}, ${alpha})`);

    ctx.fillStyle = mistGrad;
    ctx.fill();
  };

  /**
   * Vẽ một cụm sương elip với gradient mềm.
   *
   * @param puff - Hạt sương và lớp cần vẽ.
   */
  const drawFogPuff = (puff: FogPuff) => {
    ctx.save();
    ctx.translate(puff.x, puff.y);
    ctx.scale(1, puff.radiusY / puff.radiusX);

    const pGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, puff.radiusX);
    const currentAlpha = puff.baseAlpha * (0.85 + Math.sin(time * 0.8 + puff.phase) * 0.15);
    const colorPrefix = effectiveNight ? "28, 40, 60" : "232, 240, 248";

    pGrad.addColorStop(0, `rgba(${colorPrefix}, ${currentAlpha})`);
    pGrad.addColorStop(0.55, `rgba(${colorPrefix}, ${currentAlpha * 0.5})`);
    pGrad.addColorStop(1, `rgba(${colorPrefix}, 0)`);

    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(0, 0, puff.radiusX, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // ==========================================
  // 2. Vòng lặp vẽ tối đa 30 FPS, simulation theo delta thời gian thực
  // ==========================================
  const clock = createSceneClock();
  let lastPaint = -Infinity;
  let disposed = false;
  /**
   * Vẽ tối đa 30 frame/giây; simulation lấy delta từ timestamp, không từ số frame.
   *
   * @param timestamp - Timestamp của requestAnimationFrame.
   */
  const render = (timestamp: number) => {
    animationFrameId = 0;
    if (disposed || document.hidden) return;
    const still = reducedMotion || readProps().paused;
    if (!still && timestamp - lastPaint < 1000 / SCENE_CONFIG.fps - 0.5) {
      animationFrameId = requestAnimationFrame(render);
      return;
    }
    const dt = still ? 0 : clock.tick(timestamp);
    const frameScale = dt * SCENE_CONFIG.referenceFps;
    lastPaint = timestamp;
    const { temperature = 28, windSpeed = 12, sunrise, sunset, moonPhase } = readProps();
    time += dt;
    ctx.clearRect(0, 0, width, height);

    // --- TÍNH TOÁN GIÓ & GIÓ GIẬT ---
    const gustCycle = (Math.sin(time * (isStormMode ? 1.6 : 0.85)) + 1) / 2;
    const gustFactor = Math.pow(gustCycle, isStormMode ? 1.8 : 2.5);
    const baseWindFactor = Math.min(
      Math.max((windSpeed * (isStormMode ? 1.8 : 1)) / 12, 0.5),
      isStormMode ? 4.5 : 2.8,
    );
    const totalWind = baseWindFactor + gustFactor * (isStormMode ? 2.6 : 1.6);
    const windAngle = (isStormMode ? 0.32 : 0.16) * totalWind;

    // Chu trình sinh hoạt & dạo chơi của bạn nam, chú chó và chú mèo (84 giây / vòng)
    const tCycle = time % SCENE_CONFIG.cycleSeconds;

    // Hàm vẽ bong bóng thoại hoạt họa chuẩn đẹp

    /**
     * Vẽ lời thoại trang trí neo vào nhân vật, không thay điều khiển DOM.
     *
     * @param bx - Tâm ngang của bong bóng.
     * @param by - Mép trên bong bóng.
     * @param text - Nội dung thoại theo locale.
     * @param options - Màu sắc, cỡ chữ và điểm neo đuôi.
     */
    const drawSpeechBubble = (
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
    ) => {
      if (!text) return;
      const bg = options?.bg ?? "#ffffff";
      const border = options?.border ?? "#2ec4b6";
      const textColor = options?.textColor ?? "#1d3557";
      const fontSize = options?.fontSize ?? 9.5;

      ctx.save();
      ctx.font = `bold ${fontSize}px sans-serif`;
      const textWidth = ctx.measureText(text).width;
      const paddingX = 8;
      const bubbleW = textWidth + paddingX * 2;
      const bubbleH = fontSize + 8;
      const rx = bx - bubbleW / 2;
      const ry = by - bubbleH;

      ctx.shadowColor = "rgba(0, 0, 0, 0.14)";
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 2;

      ctx.fillStyle = bg;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(rx, ry, bubbleW, bubbleH, [5, 5, 5, 5]);
      ctx.fill();
      ctx.stroke();

      ctx.shadowColor = "transparent";
      const tailTipX = options?.tailX ?? bx;
      const tailTipY = options?.tailY ?? by + 4;
      ctx.beginPath();
      ctx.moveTo(bx - 3.5, ry + bubbleH - 0.5);
      ctx.lineTo(tailTipX, tailTipY);
      ctx.lineTo(bx + 3.5, ry + bubbleH - 0.5);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(bx - 3.5, ry + bubbleH);
      ctx.lineTo(tailTipX, tailTipY);
      ctx.lineTo(bx + 3.5, ry + bubbleH);
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = textColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, bx, ry + bubbleH / 2);
      ctx.restore();
    };

    // ==========================================
    // A. NỀN TRỜI & ÁNH SÁNG THIÊN THỂ (QUỸ ĐẠO THỰC TẾ)
    // ==========================================
    const now = getSystemCalendarDate();
    const currentMinutes = getTimezoneClockMinutes(DEFAULT_TIMEZONE, now);

    const sunriseMinutes = parseClockMinutes(sunrise) ?? 5 * 60 + 50;
    const sunsetMinutes = parseClockMinutes(sunset) ?? 17 * 60 + 15;

    const isRealDayTime = currentMinutes >= sunriseMinutes && currentMinutes <= sunsetMinutes;
    let realSunProgress = 0.5;
    if (isRealDayTime) {
      realSunProgress = (currentMinutes - sunriseMinutes) / (sunsetMinutes - sunriseMinutes);
    } else if (currentMinutes > sunsetMinutes) {
      realSunProgress = 1.0;
    } else {
      realSunProgress = 0.0;
    }

    // Khi người dùng bấm xem thủ công "sunny" vào ban đêm: hiển thị mặt trời ở vị trí 14h chiều (0.72)
    const effectiveSunProgress =
      activeEffect === "sunny" && !isRealDayTime ? 0.72 : Math.min(Math.max(realSunProgress, 0), 1);
    const sunX = width * (0.12 + 0.76 * effectiveSunProgress);
    const sunY = height * (0.58 - 0.42 * Math.sin(effectiveSunProgress * Math.PI));

    // Mặt trăng: bắt đầu mọc lúc hoàng hôn (sunset), lên thiên đỉnh nửa đêm, lặn lúc bình minh
    const totalNightMinutes = 24 * 60 - sunsetMinutes + sunriseMinutes;
    let minutesIntoNight = 0;
    if (currentMinutes >= sunsetMinutes) {
      minutesIntoNight = currentMinutes - sunsetMinutes;
    } else if (currentMinutes < sunriseMinutes) {
      minutesIntoNight = 24 * 60 - sunsetMinutes + currentMinutes;
    } else {
      minutesIntoNight = totalNightMinutes * 0.78;
    }
    const nightProgress = Math.min(Math.max(minutesIntoNight / totalNightMinutes, 0), 1);
    const moonX = width * (0.12 + 0.76 * nightProgress);
    const moonY = height * (0.58 - 0.42 * Math.sin(nightProgress * Math.PI));

    const effectiveMoonPhase =
      typeof moonPhase === "number" && !isNaN(moonPhase)
        ? moonPhase
        : calculateAstronomicalMoonPhase(now);

    if (isStormMode) {
      const stormGrad = ctx.createLinearGradient(0, 0, 0, height);
      stormGrad.addColorStop(0, "rgba(22, 28, 44, 0.72)");
      stormGrad.addColorStop(0.5, "rgba(35, 45, 68, 0.55)");
      stormGrad.addColorStop(1, "rgba(20, 25, 38, 0.78)");
      ctx.fillStyle = stormGrad;
      ctx.fillRect(0, 0, width, height);
    } else if (effectiveNight) {
      const nightGrad = ctx.createLinearGradient(0, 0, 0, height);
      nightGrad.addColorStop(0, "rgba(6, 10, 22, 0.95)");
      nightGrad.addColorStop(0.55, "rgba(12, 19, 38, 0.88)");
      nightGrad.addColorStop(1, "rgba(15, 24, 46, 0.82)");
      ctx.fillStyle = nightGrad;
      ctx.fillRect(0, 0, width, height);

      // Ngàn sao lấp lánh (giảm độ sáng khi trời mưa/sương che phủ ban đêm)
      const starDim = isRainMode ? 0.2 : isFogMode ? 0.38 : 1;
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const twinkle = (Math.sin(time * st.twinkleSpeed + st.twinklePhase) + 1) / 2;
        const alpha = st.baseAlpha * (0.35 + twinkle * 0.65) * starDim;

        ctx.beginPath();
        ctx.arc(st.x, st.y, st.size, 0, Math.PI * 2);
        ctx.fillStyle = `${st.color} ${alpha})`;
        ctx.shadowColor = "rgba(220, 240, 255, 0.8)";
        ctx.shadowBlur = st.hasSpike ? 8 : 3;
        ctx.fill();

        if (st.hasSpike && twinkle > 0.78) {
          const spikeLen = st.size * 3.6;
          ctx.strokeStyle = `${st.color} ${alpha * 0.65})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(st.x - spikeLen, st.y);
          ctx.lineTo(st.x + spikeLen, st.y);
          ctx.moveTo(st.x, st.y - spikeLen);
          ctx.lineTo(st.x, st.y + spikeLen);
          ctx.stroke();
        }
      }
      ctx.shadowBlur = 0;

      // Sao băng lướt qua bầu trời
      shootingStarTimer += dt;
      if (shootingStarTimer > 6.0 + Math.random() * 6.0 && !currentShootingStar) {
        shootingStarTimer = 0;
        currentShootingStar = {
          x: Math.random() * (width * 0.65),
          y: Math.random() * (height * 0.35),
          length: 110 + Math.random() * 80,
          speed: 16 + Math.random() * 8,
          angle: 0.58 + (Math.random() - 0.5) * 0.2,
          alpha: 1.0,
        };
      }

      if (currentShootingStar) {
        const ss = currentShootingStar;
        ss.x += Math.cos(ss.angle) * ss.speed * frameScale;
        ss.y += Math.sin(ss.angle) * ss.speed * frameScale;
        ss.alpha -= 0.024 * frameScale;

        const tailX = ss.x - Math.cos(ss.angle) * ss.length;
        const tailY = ss.y - Math.sin(ss.angle) * ss.length;

        const starGrad = ctx.createLinearGradient(ss.x, ss.y, tailX, tailY);
        starGrad.addColorStop(0, `rgba(255, 255, 255, ${ss.alpha})`);
        starGrad.addColorStop(0.3, `rgba(200, 230, 255, ${ss.alpha * 0.6})`);
        starGrad.addColorStop(1, "rgba(180, 220, 255, 0)");

        ctx.lineWidth = 1.6;
        ctx.strokeStyle = starGrad;
        ctx.beginPath();
        ctx.moveTo(ss.x, ss.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        if (ss.alpha <= 0 || ss.x > width || ss.y > height) {
          currentShootingStar = null;
        }
      }

      // Mặt trăng theo pha thiên văn học thực tế (Full moon vào ngày Rằm 15-16, khuyết/bán nguyệt các ngày khác)
      drawRealisticMoon(ctx, moonX, moonY, 32, effectiveMoonPhase);
    } else {
      if (activeEffect === "sunny") {
        const minutesToSunset = sunsetMinutes - currentMinutes;
        const minutesFromSunrise = currentMinutes - sunriseMinutes;
        const sunsetWarmth =
          isRealDayTime && minutesToSunset >= 0 && minutesToSunset <= 50
            ? 1 - minutesToSunset / 50
            : 0;
        const sunriseWarmth =
          isRealDayTime && minutesFromSunrise >= 0 && minutesFromSunrise <= 50
            ? 1 - minutesFromSunrise / 50
            : 0;
        const twilightRatio = Math.max(sunsetWarmth, sunriseWarmth);

        const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
        skyGrad.addColorStop(
          0,
          twilightRatio > 0
            ? `rgba(${Math.round(215 - twilightRatio * 45)}, ${Math.round(238 - twilightRatio * 68)}, ${Math.round(255 - twilightRatio * 55)}, 0.55)`
            : "rgba(215, 238, 255, 0.45)",
        );
        skyGrad.addColorStop(
          0.6,
          twilightRatio > 0
            ? `rgba(255, ${Math.round(248 - twilightRatio * 42)}, ${Math.round(255 - twilightRatio * 80)}, ${0.2 + twilightRatio * 0.2})`
            : "rgba(240, 248, 255, 0.2)",
        );
        skyGrad.addColorStop(
          1,
          twilightRatio > 0
            ? `rgba(255, ${Math.round(250 - twilightRatio * 65)}, ${Math.round(235 - twilightRatio * 95)}, ${0.35 + twilightRatio * 0.25})`
            : "rgba(255, 250, 235, 0.35)",
        );
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, height);

        const glareIntensity = Math.min(Math.max((temperature - 20) / 14, 0.5), 1.25);
        const baseSunRadius = 150 * glareIntensity;

        const sunGrad = ctx.createRadialGradient(
          sunX,
          sunY,
          25,
          sunX,
          sunY,
          baseSunRadius * (1.8 + Math.sin(time * 0.8) * 0.1),
        );
        sunGrad.addColorStop(0, `rgba(255, 245, 210, ${0.48 * glareIntensity})`);
        sunGrad.addColorStop(0.35, `rgba(255, 205, 110, ${0.22 * glareIntensity})`);
        sunGrad.addColorStop(0.7, `rgba(255, 160, 80, ${0.07 * glareIntensity})`);
        sunGrad.addColorStop(1, "rgba(255, 140, 50, 0)");

        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(sunX, sunY, baseSunRadius * 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 255, 235, 0.95)";
        ctx.shadowColor = "rgba(255, 215, 100, 0.9)";
        ctx.shadowBlur = 45;
        ctx.fill();
        ctx.shadowBlur = 0;

        const rayCount = 10;
        const rayLength = 380 * glareIntensity;
        const rayAngleOffset = time * 0.04;

        for (let i = 0; i < rayCount; i++) {
          const angle = (i * Math.PI * 2) / rayCount + rayAngleOffset;
          ctx.save();
          ctx.translate(sunX, sunY);
          ctx.rotate(angle);
          const rayGrad = ctx.createLinearGradient(0, 0, rayLength, 0);
          rayGrad.addColorStop(0, `rgba(255, 245, 190, ${0.14 * glareIntensity})`);
          rayGrad.addColorStop(0.5, `rgba(255, 215, 130, ${0.04 * glareIntensity})`);
          rayGrad.addColorStop(1, "rgba(255, 200, 100, 0)");
          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(38, -14);
          ctx.lineTo(rayLength, 0);
          ctx.lineTo(38, 14);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      } else if (activeEffect === "rain") {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
        skyGrad.addColorStop(0, "rgba(185, 205, 225, 0.35)");
        skyGrad.addColorStop(1, "rgba(205, 220, 235, 0.2)");
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, height);
      } else if (isFogMode) {
        const fogGrad = ctx.createLinearGradient(0, 0, 0, height);
        fogGrad.addColorStop(0, "rgba(215, 230, 242, 0.75)");
        fogGrad.addColorStop(0.5, "rgba(228, 238, 246, 0.65)");
        fogGrad.addColorStop(1, "rgba(238, 245, 250, 0.85)");
        ctx.fillStyle = fogGrad;
        ctx.fillRect(0, 0, width, height);

        const sunFogGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 180);
        sunFogGrad.addColorStop(0, "rgba(255, 252, 235, 0.6)");
        sunFogGrad.addColorStop(0.3, "rgba(255, 248, 215, 0.25)");
        sunFogGrad.addColorStop(1, "rgba(255, 245, 200, 0)");
        ctx.fillStyle = sunFogGrad;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 180, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // ==========================================
    // B. SƯƠNG MÙ TẦNG SÂU (BACKGROUND FOG)
    // ==========================================
    if (isFogMode) {
      for (let i = 0; i < fogPuffs.length; i++) {
        const puff = fogPuffs[i];
        if (puff.layer !== "back") continue;

        puff.x += puff.speedX * (totalWind * 0.6) * frameScale;
        if (puff.x > width + puff.radiusX) {
          puff.x = -puff.radiusX;
          puff.y = height * 0.1 + Math.random() * (height * 0.5);
        }
        drawFogPuff(puff);
      }
    }

    // --- CHỚP SẤM VÀ TIA SÉT ---
    const shouldTriggerLightning =
      isStormMode || (activeEffect === "rain" && rainIntensity === "heavy");

    if (shouldTriggerLightning && !reducedMotion) {
      lightningTimer += dt;
      const triggerThreshold = isStormMode ? 3.5 + Math.random() * 4.5 : 9.0 + Math.random() * 7;
      if (lightningTimer > triggerThreshold) {
        lightningTimer = 0;
        triggerLightning();
      }
    }

    if (lightningOpacity > 0) {
      lightningOpacity = Math.max(0, lightningOpacity - 0.045);
      ctx.fillStyle = `rgba(235, 245, 255, ${lightningOpacity})`;
      ctx.fillRect(0, 0, width, height);
    }

    for (let b = activeBolts.length - 1; b >= 0; b--) {
      const bolt = activeBolts[b];
      bolt.alpha -= 0.055 * frameScale;
      if (bolt.alpha <= 0) {
        activeBolts.splice(b, 1);
        continue;
      }

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Tầng 1: Vầng sáng ion hóa màu tím lam lan tỏa khắp bầu trời
      ctx.shadowColor = "rgba(135, 205, 255, 0.95)";
      ctx.shadowBlur = 35;
      ctx.strokeStyle = `rgba(160, 220, 255, ${bolt.alpha * 0.45})`;
      for (let s = 0; s < bolt.segments.length; s++) {
        const seg = bolt.segments[s];
        ctx.lineWidth = seg.width * 3.2;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();
      }

      // Tầng 2: Luồng điện cao thế xanh ngọc điện tử
      ctx.shadowColor = "rgba(180, 240, 255, 1.0)";
      ctx.shadowBlur = 16;
      ctx.strokeStyle = `rgba(205, 245, 255, ${bolt.alpha * 0.8})`;
      for (let s = 0; s < bolt.segments.length; s++) {
        const seg = bolt.segments[s];
        ctx.lineWidth = seg.width * 1.8;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();
      }

      // Tầng 3: Lõi plasma trắng tinh chói lòa
      ctx.shadowBlur = 6;
      ctx.strokeStyle = `rgba(255, 255, 255, ${bolt.alpha})`;
      for (let s = 0; s < bolt.segments.length; s++) {
        const seg = bolt.segments[s];
        ctx.lineWidth = Math.max(1, seg.width * 0.9);
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // --- LÀN GIÓ THOẢNG QUA ---
    ctx.lineWidth = isStormMode ? 1.8 : 1.2;
    for (let i = 0; i < windStreams.length; i++) {
      const ws = windStreams[i];
      ws.x += ws.speed * totalWind * frameScale;
      if (ws.x > width + 250) {
        ws.x = -ws.length - Math.random() * 200;
        ws.y = Math.random() * height * 0.85;
      }

      ctx.beginPath();
      ctx.strokeStyle = isStormMode
        ? `rgba(200, 225, 255, ${ws.alpha * 1.2})`
        : effectiveDay
          ? `rgba(180, 215, 240, ${ws.alpha * (0.8 + gustFactor * 0.6)})`
          : `rgba(230, 245, 255, ${ws.alpha * (0.6 + gustFactor * 0.6)})`;
      ctx.moveTo(ws.x, ws.y);
      ctx.bezierCurveTo(
        ws.x + ws.length * 0.4,
        ws.y + Math.sin(time * 2 + i) * 14,
        ws.x + ws.length * 0.7,
        ws.y - Math.sin(time * 2 + i) * 14,
        ws.x + ws.length,
        ws.y + 4,
      );
      ctx.stroke();
    }

    // ==========================================
    // B.2. DẢI ĐẤT CHÂN TRANG XANH MƯỢT (MINIMAL FOOTER DIORAMA GROUND)
    // ==========================================
    // Bối cục tinh giản ở sát đáy màn hình để không che lấp các card trung tâm
    const {
      groundBaseY,
      treeBaseX,
      cottageW,
      cottageX,
      cottageY,
      dogHouseX,
      dogHouseY,
      catCondoX,
      catCondoY,
      pondX,
      pondY,
      pondRadiusX,
      pondRadiusY,
      treeScale,
    } = getSceneLayout(width, height);

    // 0. Lớp nền xa: Đồi xanh mờ và mây trôi chậm theo gió
    drawFarHillsAndClouds(ctx, {
      width,
      height,
      groundBaseY,
      time,
      totalWind,
      effectiveDay,
      isStormMode,
      isRainMode,
      isFogMode,
    });

    // 1. Thảm cỏ xanh chân trang uốn lượn mềm mại
    ctx.beginPath();
    ctx.moveTo(0, groundBaseY - 10);
    ctx.bezierCurveTo(
      width * 0.28,
      groundBaseY - 18,
      width * 0.65,
      groundBaseY - 6,
      width,
      groundBaseY - 12,
    );
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();

    const lawnGrad = ctx.createLinearGradient(0, groundBaseY - 18, 0, height);
    if (isStormMode) {
      lawnGrad.addColorStop(0, "#2c5436");
      lawnGrad.addColorStop(0.5, "#204028");
      lawnGrad.addColorStop(1, "#14281a");
    } else if (effectiveDay) {
      lawnGrad.addColorStop(0, "#5ba349");
      lawnGrad.addColorStop(0.38, "#478939");
      lawnGrad.addColorStop(0.75, "#376f2d");
      lawnGrad.addColorStop(1, "#275220");
    } else {
      lawnGrad.addColorStop(0, "#1c3c22");
      lawnGrad.addColorStop(0.5, "#112817");
      lawnGrad.addColorStop(1, "#09170d");
    }
    ctx.fillStyle = lawnGrad;
    ctx.fill();

    // 2. Dải viền đất mộc chân trang
    ctx.beginPath();
    ctx.moveTo(0, height - 16);
    ctx.bezierCurveTo(width * 0.35, height - 22, width * 0.7, height - 14, width, height - 16);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();

    const soilGrad = ctx.createLinearGradient(0, height - 22, 0, height);
    soilGrad.addColorStop(0, effectiveDay ? "#3b2316" : "#170e08");
    soilGrad.addColorStop(1, effectiveDay ? "#20120a" : "#0c0704");
    ctx.fillStyle = soilGrad;
    ctx.fill();

    // 3. Đường sỏi cuội nhỏ nhắn nối bến câu cá với hiên nhà
    const pathStartX = pondX + pondRadiusX + 10;
    const pathEndX = cottageX + 18;
    const stoneCount = Math.max(5, Math.floor((pathEndX - pathStartX) / 32));

    for (let s = 0; s < stoneCount; s++) {
      const tStep = s / stoneCount;
      const sx = pathStartX + tStep * (pathEndX - pathStartX) + Math.sin(s * 1.8) * 3;
      const sy = groundBaseY + 6 + Math.cos(s * 1.5) * 2;

      ctx.beginPath();
      ctx.ellipse(sx, sy, 6.5 + (s % 3), 2.8, 0.08, 0, Math.PI * 2);
      ctx.fillStyle = effectiveDay ? "rgba(185, 175, 160, 0.85)" : "rgba(85, 90, 100, 0.75)";
      ctx.fill();
      ctx.strokeStyle = effectiveDay ? "rgba(135, 125, 110, 0.4)" : "rgba(45, 50, 55, 0.5)";
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }

    // 4. Khoảng giữa sân: Ghế gỗ, đèn lồng sân vườn và cỏ lau hoa dại
    drawMidgroundGarden(ctx, {
      groundBaseY,
      pathStartX,
      pathEndX: catCondoX - 28,
      time,
      totalWind,
      effectiveDay,
      isStormMode,
    });

    // ==========================================
    // D. CÂY CỔ THỤ NGHỆ THUẬT (ANCIENT GHIBLI TREE)
    // ==========================================
    drawAncientTree(ctx, {
      treeBaseX,
      groundBaseY,
      treeScale,
      time,
      totalWind,
      gustFactor,
      baseWindFactor,
      effectiveDay,
      effectiveNight,
      isStormMode,
      isRainMode,
      activeEffect,
      /**
       * Đồng bộ trạng thái hạt mưa theo callback của hiệu ứng thời tiết.
       *
       * @param x - Tọa độ ngang cần kẹp hoặc quy đổi.
       * @param y - Tọa độ dọc cần kẹp hoặc quy đổi.
       */
      onRainDrip: (x, y) => {
        drips.push({
          x,
          y,
          speedY: 2.5 + Math.random() * 3,
          alpha: 0.8,
        });
      },
    });

    // ==========================================
    // E. NGÔI NHÀ CỔ TÍCH CHÂU ÂU GHIBLI (FAIRY TALE ALPINE COTTAGE)
    // ==========================================
    paintCottage(ctx, cottageX, cottageY);
    ctx.save();
    ctx.translate(cottageX, cottageY);
    ctx.scale(0.85, 0.85);
    const chimX = cottageW - 28;
    const chimY = -174;
    // Khói nhả bồng bềnh uốn theo chiều gió
    for (let i = 0; i < chimneySmoke.length; i++) {
      const smk = chimneySmoke[i];
      smk.y -= smk.speedY * frameScale;
      smk.x += (smk.speedX + totalWind * 0.45) * frameScale;
      smk.size += 0.22 * frameScale;
      smk.alpha -= 0.007 * frameScale;

      if (smk.alpha <= 0) {
        smk.x = chimX + 12;
        smk.y = chimY - 5;
        smk.size = 4;
        smk.alpha = 0.62;
      }

      ctx.beginPath();
      ctx.arc(smk.x, smk.y, smk.size, 0, Math.PI * 2);
      ctx.fillStyle = effectiveDay
        ? `rgba(235, 240, 248, ${smk.alpha * 0.68})`
        : `rgba(175, 190, 215, ${smk.alpha * 0.48})`;
      ctx.fill();
    }

    ctx.restore();

    // ==========================================
    // E.1. HỒ CÁ KOI SINH THÁI & BẾN CÂU CÁ (FISH POND & FISHING DOCK)
    // ==========================================
    ctx.save();

    // Bờ hồ xếp đá cuội tròn tự nhiên quanh mép nước
    const stoneStep = 0.38;
    for (let a = 0; a < Math.PI * 2; a += stoneStep) {
      const stoneDistX = pondRadiusX + 5 + Math.sin(a * 4) * 2;
      const stoneDistY = pondRadiusY + 3 + Math.cos(a * 3) * 1.5;
      const stX = pondX + Math.cos(a) * stoneDistX;
      const stY = pondY + Math.sin(a) * stoneDistY;
      const stRadius = 5.5 + Math.sin(a * 7) * 2;

      ctx.beginPath();
      ctx.ellipse(stX, stY, stRadius, stRadius * 0.55, a * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = effectiveDay
        ? Math.floor(a * 10) % 2 === 0
          ? "#96897b"
          : "#b5a898"
        : Math.floor(a * 10) % 2 === 0
          ? "#33312e"
          : "#45413c";
      ctx.fill();
      ctx.strokeStyle = effectiveDay ? "rgba(70, 60, 50, 0.4)" : "rgba(20, 20, 20, 0.5)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Mặt nước hồ cá (Gradient ngọc bích sâu thẳm trong veo)
    ctx.beginPath();
    ctx.ellipse(pondX, pondY, pondRadiusX, pondRadiusY, 0, 0, Math.PI * 2);
    const pondWaterGrad = ctx.createRadialGradient(
      pondX - 8,
      pondY - 4,
      6,
      pondX,
      pondY,
      pondRadiusX,
    );
    if (effectiveDay) {
      pondWaterGrad.addColorStop(0, "rgba(78, 195, 212, 0.92)");
      pondWaterGrad.addColorStop(0.65, "rgba(38, 142, 162, 0.96)");
      pondWaterGrad.addColorStop(1, "rgba(20, 92, 108, 0.98)");
    } else {
      pondWaterGrad.addColorStop(0, "rgba(26, 75, 92, 0.9)");
      pondWaterGrad.addColorStop(0.65, "rgba(14, 46, 58, 0.95)");
      pondWaterGrad.addColorStop(1, "rgba(8, 26, 34, 0.98)");
    }
    ctx.fillStyle = pondWaterGrad;
    ctx.fill();

    // Gợn sóng nước hồ lăn tăn
    const rippleWave = Math.sin(time * 2.5);
    ctx.strokeStyle = effectiveDay ? "rgba(255, 255, 255, 0.35)" : "rgba(160, 220, 240, 0.2)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(
      pondX - 6 + rippleWave * 3,
      pondY - 3,
      pondRadiusX * 0.6,
      pondRadiusY * 0.55,
      0,
      0,
      Math.PI,
    );
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(
      pondX + 10 - rippleWave * 2,
      pondY + 4,
      pondRadiusX * 0.45,
      pondRadiusY * 0.4,
      0,
      0.2,
      Math.PI * 0.9,
    );
    ctx.stroke();

    // Đàn cá Koi bơi lội dưới làn nước (3 chú cá Koi xinh đẹp)
    const koiList = [
      {
        angle: time * 0.95,
        rX: pondRadiusX * 0.62,
        rY: pondRadiusY * 0.55,
        color: "#f77f00",
        spot: "#d62828",
        size: 8.5,
      },
      {
        angle: time * 0.78 + Math.PI,
        rX: pondRadiusX * 0.48,
        rY: pondRadiusY * 0.42,
        color: "#fcbf49",
        spot: "#ffffff",
        size: 7.5,
      },
      {
        angle: -time * 0.85 + 1.2,
        rX: pondRadiusX * 0.35,
        rY: pondRadiusY * 0.32,
        color: "#e63946",
        spot: "#ffffff",
        size: 6.8,
      },
    ];

    for (let k = 0; k < koiList.length; k++) {
      const koi = koiList[k];
      const kx = pondX + Math.cos(koi.angle) * koi.rX;
      const ky = pondY + Math.sin(koi.angle) * koi.rY;
      const heading = koi.angle + Math.PI / 2 + (k === 2 ? Math.PI : 0);
      const tailWiggle = Math.sin(time * 7 + k * 2) * 0.4;

      ctx.save();
      ctx.translate(kx, ky);
      ctx.rotate(heading);

      // Đuôi cá quẫy sóng
      ctx.save();
      ctx.rotate(tailWiggle);
      ctx.beginPath();
      ctx.moveTo(0, koi.size * 0.8);
      ctx.lineTo(-koi.size * 0.45, koi.size * 1.55);
      ctx.lineTo(koi.size * 0.45, koi.size * 1.55);
      ctx.closePath();
      ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
      ctx.fill();
      ctx.restore();

      // Thân cá Koi hình thoi mượt mà
      ctx.beginPath();
      ctx.ellipse(0, 0, koi.size * 0.38, koi.size * 0.95, 0, 0, Math.PI * 2);
      ctx.fillStyle = koi.color;
      ctx.fill();

      // Đốm hoa văn trên lưng cá
      ctx.beginPath();
      ctx.ellipse(0, -koi.size * 0.2, koi.size * 0.24, koi.size * 0.4, 0, 0, Math.PI * 2);
      ctx.fillStyle = koi.spot;
      ctx.fill();

      // Vây ngực cá trong suốt
      ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
      ctx.beginPath();
      ctx.ellipse(-koi.size * 0.4, 0, koi.size * 0.28, koi.size * 0.15, -0.5, 0, Math.PI * 2);
      ctx.ellipse(koi.size * 0.4, 0, koi.size * 0.28, koi.size * 0.15, 0.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Lá sen (Lily pads) và Hoa sen/súng nở trên mặt hồ
    const lilyPads = [
      { x: pondX - pondRadiusX * 0.45, y: pondY - 4, r: 8.5 },
      { x: pondX + pondRadiusX * 0.38, y: pondY - 6, r: 7.2 },
      { x: pondX + pondRadiusX * 0.15, y: pondY + 6, r: 6.5 },
    ];

    for (let lp = 0; lp < lilyPads.length; lp++) {
      const pad = lilyPads[lp];
      ctx.save();
      ctx.translate(pad.x, pad.y);
      ctx.fillStyle = effectiveDay ? "#2d6a4f" : "#132a20";
      ctx.beginPath();
      ctx.arc(0, 0, pad.r, 0.35, Math.PI * 2 - 0.35);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = effectiveDay ? "#40916c" : "#1b4332";
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Hoa sen nở trên lá sen thứ nhất
      if (lp === 0) {
        ctx.fillStyle = "#ff70a6";
        ctx.beginPath();
        ctx.arc(2, -3, 3.5, 0, Math.PI * 2);
        ctx.arc(-2, -3, 3.5, 0, Math.PI * 2);
        ctx.arc(0, -5, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffd166";
        ctx.beginPath();
        ctx.arc(0, -3, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Cầu gỗ / Bến câu cá (Wooden Fishing Dock) vươn ra bờ hồ bên trái
    const dockX = pondX - pondRadiusX - 18;
    const dockY = pondY - 8;
    const dockW = 58;
    const dockH = 11;

    // Cọc gỗ cắm mép nước
    ctx.fillStyle = effectiveDay ? "#583a24" : "#1f150d";
    ctx.fillRect(dockX + dockW - 7, dockY + dockH - 2, 5, 13);
    ctx.fillRect(dockX + 12, dockY + dockH - 2, 5, 10);

    // Tấm ván gỗ bến câu
    ctx.fillStyle = effectiveDay ? "#9c6644" : "#3b2619";
    ctx.fillRect(dockX, dockY, dockW, dockH);
    ctx.strokeStyle = effectiveDay ? "#7f4f24" : "#24170f";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(dockX, dockY, dockW, dockH);

    // Vạch các thớ gỗ lát sàn bến
    for (let px = dockX + 8; px < dockX + dockW; px += 8) {
      ctx.beginPath();
      ctx.moveTo(px, dockY);
      ctx.lineTo(px, dockY + dockH);
      ctx.stroke();
    }

    ctx.restore();

    // ==========================================
    // E.2. KHU VƯỜN HOA & HÀNG RÀO MỘC MẠC (ARTISTIC RUSTIC FENCE & FLOWER BUSHES)
    // ==========================================
    ctx.save();

    // 1. Hàng rào gỗ đồng quê 2 thanh ngang thanh thoát (Rustic 2-Rail Country Fence)
    const fenceX1 = catCondoX - 35;
    const fenceX2 = cottageX - 15;
    const fenceH = 24;
    const fenceY = groundBaseY - 14;

    // Cọc rào gỗ tròn mộc mạc (chỉ 5-6 cọc cách nhau 44px rộng rãi, không bị dày đặc như mã vạch)
    ctx.fillStyle = effectiveDay ? "#8d6a4a" : "#2b1e15";
    ctx.strokeStyle = effectiveDay ? "#6b4e33" : "#1a120c";
    ctx.lineWidth = 1;

    for (let fx = fenceX1; fx <= fenceX2; fx += 44) {
      ctx.beginPath();
      ctx.roundRect(fx - 2.5, fenceY - fenceH, 5, fenceH + 8, [2.5, 2.5, 0, 0]);
      ctx.fill();
      ctx.stroke();

      // Nút thớ gỗ
      ctx.fillStyle = effectiveDay ? "#6b4e33" : "#1a120c";
      ctx.beginPath();
      ctx.arc(fx, fenceY - fenceH * 0.45, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = effectiveDay ? "#8d6a4a" : "#2b1e15";
    }

    // 2 thanh gỗ ngang chạy dọc hàng rào
    ctx.fillStyle = effectiveDay ? "rgba(160, 125, 92, 0.95)" : "rgba(45, 32, 22, 0.95)";
    ctx.fillRect(fenceX1 - 4, fenceY - fenceH * 0.82, fenceX2 - fenceX1 + 8, 3.2);
    ctx.strokeRect(fenceX1 - 4, fenceY - fenceH * 0.82, fenceX2 - fenceX1 + 8, 3.2);

    ctx.fillRect(fenceX1 - 4, fenceY - fenceH * 0.38, fenceX2 - fenceX1 + 8, 3.2);
    ctx.strokeRect(fenceX1 - 4, fenceY - fenceH * 0.38, fenceX2 - fenceX1 + 8, 3.2);

    // 2. Các cụm hoa bụi tự nhiên mềm mại (Painterly Flower Clusters)
    // Cụm 1: Bụi hoa cẩm tú cầu xanh lam & hồng phấn cạnh hiên nhà

    /**
     * Vẽ bụi cẩm tú cầu gồm nền lá và cụm hoa.
     *
     * @param cx - Mốc ngang.
     * @param cy - Mốc dọc.
     * @param color - Màu hoa.
     * @param leafColor - Màu lá.
     */
    const drawHydrangeaBush = (cx: number, cy: number, color: string, leafColor: string) => {
      // Tán lá xanh nền
      ctx.fillStyle = leafColor;
      ctx.beginPath();
      ctx.arc(cx - 10, cy - 6, 9, 0, Math.PI * 2);
      ctx.arc(cx + 8, cy - 8, 11, 0, Math.PI * 2);
      ctx.arc(cx, cy - 14, 12, 0, Math.PI * 2);
      ctx.arc(cx + 12, cy - 4, 8, 0, Math.PI * 2);
      ctx.fill();

      // Các chùm hoa nở rộ mềm mại
      ctx.fillStyle = color;
      const petals = [
        { x: cx - 6, y: cy - 14, r: 6.5 },
        { x: cx + 4, y: cy - 16, r: 7 },
        { x: cx - 10, y: cy - 8, r: 5.5 },
        { x: cx + 2, y: cy - 8, r: 6.5 },
        { x: cx + 10, y: cy - 10, r: 5.5 },
      ];
      for (const p of petals) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Nhụy hoa li ti
      ctx.fillStyle = effectiveDay ? "#ffffff" : "#d8e2dc";
      for (const p of petals) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    // Vẽ bụi hoa cạnh hiên nhà (Cottage base)
    drawHydrangeaBush(
      cottageX + 16,
      groundBaseY - 2,
      effectiveDay ? "#90e0ef" : "#2b4c59",
      effectiveDay ? "#2d6a4f" : "#132a20",
    );
    drawHydrangeaBush(
      cottageX + 38,
      groundBaseY + 2,
      effectiveDay ? "#f72585" : "#591334",
      effectiveDay ? "#1b4332" : "#0d1f18",
    );

    // Cụm 2: Cụm hoa hướng dương ven hàng rào

    /**
     * Vẽ hoa hướng dương tại vị trí cố định trong vườn.
     *
     * @param sx - Mốc ngang.
     * @param sy - Mốc dọc.
     */
    const drawSunflower = (sx: number, sy: number) => {
      const sway = Math.sin(time * 2.5 + sx) * 2;
      ctx.strokeStyle = effectiveDay ? "#2d6a4f" : "#132a20";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + sway * 0.4, sy - 12, sx + sway, sy - 24);
      ctx.stroke();

      ctx.fillStyle = effectiveDay ? "#ffb703" : "#664800";
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
        ctx.beginPath();
        ctx.arc(sx + sway + Math.cos(a) * 6, sy - 24 + Math.sin(a) * 6, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = effectiveDay ? "#582f0e" : "#221205";
      ctx.beginPath();
      ctx.arc(sx + sway, sy - 24, 4.2, 0, Math.PI * 2);
      ctx.fill();
    };

    drawSunflower(dogHouseX - 22, groundBaseY - 4);
    drawSunflower(dogHouseX - 38, groundBaseY - 2);

    // Cụm 3: Cụm hoa oải hương (Lavender) ven hồ

    /**
     * Vẽ nhánh oải hương ở đường viền vườn.
     *
     * @param lx - Mốc ngang.
     * @param ly - Mốc dọc.
     */
    const drawLavender = (lx: number, ly: number) => {
      const sway = Math.sin(time * 3 + lx) * 2.2;
      ctx.strokeStyle = effectiveDay ? "#52b788" : "#1d4734";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.quadraticCurveTo(lx + sway * 0.5, ly - 8, lx + sway, ly - 16);
      ctx.stroke();

      ctx.fillStyle = effectiveDay ? "#7209b7" : "#320452";
      ctx.beginPath();
      ctx.arc(lx + sway, ly - 18, 2.2, 0, Math.PI * 2);
      ctx.arc(lx + sway - 1, ly - 15, 2.2, 0, Math.PI * 2);
      ctx.arc(lx + sway + 1, ly - 12, 2.2, 0, Math.PI * 2);
      ctx.fill();
    };

    drawLavender(pondX + pondRadiusX + 6, groundBaseY + 12);
    drawLavender(pondX + pondRadiusX + 16, groundBaseY + 14);
    drawLavender(pondX + pondRadiusX + 26, groundBaseY + 15);

    ctx.restore();

    // ==========================================
    // F. CHUỒNG RIÊNG CHO CHÚ CHÓ (DEDICATED DOGHOUSE - TO RÕ BỀ THẾ)
    // ==========================================
    ctx.save();
    ctx.translate(dogHouseX, dogHouseY);
    ctx.scale(0.72, 0.72);

    // Bóng đổ
    ctx.beginPath();
    ctx.ellipse(44, 4, 52, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
    ctx.fill();

    // Tường chuồng gỗ (mở rộng để chứa vừa chú chó to lớn)
    const dogW = 86;
    const dogH = 66;
    ctx.beginPath();
    ctx.roundRect(0, -dogH, dogW, dogH, [4, 4, 0, 0]);
    const dogWallGrad = ctx.createLinearGradient(0, -dogH, 0, 0);
    dogWallGrad.addColorStop(0, effectiveDay ? "#dfb079" : "#463422");
    dogWallGrad.addColorStop(1, effectiveDay ? "#b88750" : "#2c1f13");
    ctx.fillStyle = dogWallGrad;
    ctx.fill();

    // Mái ngói đỏ chuồng chó chữ A
    ctx.beginPath();
    ctx.moveTo(-8, -dogH);
    ctx.lineTo(dogW / 2, -dogH - 32);
    ctx.lineTo(dogW + 8, -dogH);
    ctx.closePath();
    const dogRoofGrad = ctx.createLinearGradient(0, -dogH - 32, 0, -dogH);
    dogRoofGrad.addColorStop(0, effectiveDay ? "#cc4c35" : "#441810");
    dogRoofGrad.addColorStop(1, effectiveDay ? "#993322" : "#280d08");
    ctx.fillStyle = dogRoofGrad;
    ctx.fill();
    ctx.strokeStyle = effectiveDay ? "#6e2114" : "#1a0805";
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // Cửa vòm ra vào rộng rãi
    const dogDoorW = 40;
    const dogDoorH = 50;
    const dogDoorX = (dogW - dogDoorW) / 2;
    const dogDoorY = -dogDoorH;

    ctx.beginPath();
    ctx.roundRect(dogDoorX, dogDoorY, dogDoorW, dogDoorH, [20, 20, 0, 0]);
    ctx.fillStyle = effectiveDay ? "#2b160b" : "#120803";
    ctx.fill();

    // Nệm ấm bên trong chuồng
    ctx.fillStyle = effectiveDay ? "#d94e34" : "#4d1b12";
    ctx.fillRect(dogDoorX + 2, -4, dogDoorW - 4, 4);

    // Biển tên hình khúc xương phía trên cửa (Bone Nameplate)
    const boneX = dogW / 2;
    const boneY = -dogH - 12;
    ctx.fillStyle = "#fffdf0";
    ctx.beginPath();
    ctx.roundRect(boneX - 16, boneY - 6, 32, 12, [5, 5, 5, 5]);
    ctx.fill();
    ctx.arc(boneX - 16, boneY - 5, 3.2, 0, Math.PI * 2);
    ctx.arc(boneX - 16, boneY + 5, 3.2, 0, Math.PI * 2);
    ctx.arc(boneX + 16, boneY - 5, 3.2, 0, Math.PI * 2);
    ctx.arc(boneX + 16, boneY + 5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#8d5b2d";
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Bát thức ăn của chó bên cạnh chuồng
    const bowlX = -18;
    const bowlY = 0;
    ctx.fillStyle = effectiveDay ? "#3a86ff" : "#1e4480";
    ctx.beginPath();
    ctx.ellipse(bowlX, bowlY - 3, 10, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // ==========================================
    // G. CHUỒNG RIÊNG CHO CHÚ MÈO MƯỚP (DEDICATED CAT CONDO - TO RỘNG)
    // ==========================================
    ctx.save();
    ctx.translate(catCondoX, catCondoY);
    ctx.scale(0.72, 0.72);

    // Bóng đổ
    ctx.beginPath();
    ctx.ellipse(35, 4, 42, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
    ctx.fill();

    // Tầng 1: Ngôi nhà hộp gỗ cho mèo mướp (Cat Cabin)
    const catBoxW = 66;
    const catBoxH = 58;
    ctx.beginPath();
    ctx.roundRect(0, -catBoxH, catBoxW, catBoxH, [4, 4, 0, 0]);
    const catWallGrad = ctx.createLinearGradient(0, -catBoxH, 0, 0);
    catWallGrad.addColorStop(0, effectiveDay ? "#cfb38a" : "#3d3224");
    catWallGrad.addColorStop(1, effectiveDay ? "#a88a62" : "#261e14");
    ctx.fillStyle = catWallGrad;
    ctx.fill();

    // Cửa vòm độc đáo hình ĐẦU MÈO CÓ TAI (Cat-Head Shaped Entry)
    const catEntryCenterX = catBoxW / 2;
    const catEntryCenterY = -catBoxH / 2 + 2;

    ctx.fillStyle = effectiveDay ? "#26160d" : "#0f0804";
    ctx.beginPath();
    ctx.arc(catEntryCenterX, catEntryCenterY, 16, 0, Math.PI * 2);
    ctx.fill();

    // Hai tai mèo nhọn của cửa
    ctx.beginPath();
    ctx.moveTo(catEntryCenterX - 13, catEntryCenterY - 6);
    ctx.lineTo(catEntryCenterX - 16, catEntryCenterY - 20);
    ctx.lineTo(catEntryCenterX - 5, catEntryCenterY - 13);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(catEntryCenterX + 5, catEntryCenterY - 13);
    ctx.lineTo(catEntryCenterX + 16, catEntryCenterY - 20);
    ctx.lineTo(catEntryCenterX + 13, catEntryCenterY - 6);
    ctx.closePath();
    ctx.fill();

    // Tầng 2: Cột cào móng (Scratching Post) nối lên ban công quan sát
    const postX = catBoxW / 2;
    const postTopY = -catBoxH - 44;

    ctx.strokeStyle = effectiveDay ? "#d4b58a" : "#4a3c2c";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(postX, -catBoxH);
    ctx.lineTo(postX, postTopY);
    ctx.stroke();

    // Vòng dây thừng quấn quanh cột cào móng
    ctx.strokeStyle = effectiveDay ? "#8a6d47" : "#261d13";
    ctx.lineWidth = 1.3;
    for (let r = -catBoxH - 5; r > postTopY; r -= 5) {
      ctx.beginPath();
      ctx.moveTo(postX - 6, r);
      ctx.lineTo(postX + 6, r);
      ctx.stroke();
    }

    // Ban công / Đĩa nệm quan sát tầng trên (Observation Perch)
    const balconyW = 74;
    ctx.beginPath();
    ctx.ellipse(postX, postTopY, balconyW * 0.42, 7.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = effectiveDay ? "#995d3f" : "#321e14";
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(postX, postTopY - 3, balconyW * 0.36, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = effectiveDay ? "#e76f51" : "#542114";
    ctx.fill();

    // Quả bóng len đung đưa dưới ban công (Dangling Yarn Ball)
    const yarnSwing = Math.sin(time * 3) * 3.5 + totalWind * 4.5;
    const yarnOriginX = postX + 18;
    const yarnOriginY = postTopY + 2;
    const yarnBallX = yarnOriginX + yarnSwing;
    const yarnBallY = yarnOriginY + 16;

    ctx.strokeStyle = effectiveDay ? "#ffb703" : "#805c00";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(yarnOriginX, yarnOriginY);
    ctx.lineTo(yarnBallX, yarnBallY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(yarnBallX, yarnBallY, 4, 0, Math.PI * 2);
    ctx.fillStyle = effectiveDay ? "#e63946" : "#66181e";
    ctx.fill();

    ctx.restore();

    // Chim bay trên bầu trời xa & bướm quanh hoa vào ban ngày nắng
    drawBirdsAndButterflies(ctx, {
      width,
      groundBaseY,
      pondX,
      cottageX,
      time,
      effectiveDay,
      isRainMode,
      isFogMode,
      reducedMotion,
    });

    // Các kịch bản ngẫu nhiên mượt mà (chim ghé ghế/chuồng, cá Koi nhảy, cú mèo ban đêm)
    const gardenSpan = catCondoX - 28 - pathStartX;
    randomDirector.updateAndDraw(ctx, {
      width,
      groundBaseY,
      treeBaseX,
      pondX,
      pondY,
      pondRadiusX,
      benchX: pathStartX + gardenSpan * 0.42,
      dogHouseX,
      time,
      dt: dt,
      effectiveDay,
      isRainMode,
      isFogMode,
      reducedMotion,
    });

    // ==========================================
    const isIndoors = isRainMode;
    drawAngler({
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
    });

    // I. HÀNH VI CHÓ, MÈO MƯỚP & KỊCH BẢN ĐÊM HÀI HƯỚC
    // ==========================================

    // ----------------------------------------
    // KỊCH BẢN KHÁCH ĐÊM HÀI HƯỚC (NIGHTTIME VISITOR)
    // ----------------------------------------
    if (effectiveNight && !isStormMode) {
      if (!thief.active) {
        thiefCooldown -= dt;
        if (thiefCooldown <= 0) {
          thief.active = true;
          thief.state = "sneaking";
          thief.x = Math.max(treeBaseX - 35, 10);
          thief.y = groundBaseY - 2;
          thief.speed = 1.3;
          thief.bubbleText =
            readProps().locale === ENGLISH_LOCALE_CODE ? "Shh... 🤫" : "Suỵt... 🤫";
          thief.timer = 0;
          thiefCooldown = 28.0 + Math.random() * 15.0; // Xuất hiện định kỳ
        }
      } else {
        thief.timer += dt;

        if (thief.state === "sneaking") {
          thief.x += thief.speed * frameScale;
          if (thief.x >= dogHouseX - 65) {
            thief.state = "alerted";
            thief.timer = 0;
            thief.bubbleText =
              readProps().locale === ENGLISH_LOCALE_CODE
                ? "Ah! Guard dog! 😱"
                : "Á! Chó giữ nhà! 😱";
          }
        } else if (thief.state === "alerted") {
          if (thief.timer > 0.8) {
            thief.state = "bitten";
            thief.timer = 0;
            thief.bubbleText =
              readProps().locale === ENGLISH_LOCALE_CODE
                ? "Ouch! It got my pants! 💥"
                : "Úi chà! Bị túm gấu quần rồi! 💥";
          }
        } else if (thief.state === "bitten") {
          if (thief.timer > 1.2) {
            thief.state = "fleeing";
            thief.timer = 0;
            thief.bubbleText =
              readProps().locale === ENGLISH_LOCALE_CODE ? "Run for it! 💨" : "Chạy mau thôiii! 💨";
          }
        } else if (thief.state === "fleeing") {
          thief.x -= 6.8 * frameScale; // Bỏ chạy thục mạng sang trái
          if (thief.x < -60) {
            thief.active = false;
          }
        }

        // Vẽ nhân vật khách đêm
        const tfX = thief.x;
        const tfY = thief.state === "bitten" ? groundBaseY - 14 : groundBaseY - 2;
        const sneakStep = Math.sin(time * 8) * 3;
        const runStep = Math.sin(time * 24) * 6;

        ctx.save();
        ctx.translate(tfX, tfY);

        // Hướng quay mặt
        if (thief.state === "fleeing") {
          ctx.scale(-1, 1);
        }

        // Bao tải vác trên vai
        ctx.beginPath();
        ctx.ellipse(-12, -26, 11, 15, -0.3, 0, Math.PI * 2);
        ctx.fillStyle = "#8a582e";
        ctx.fill();
        ctx.fillStyle = "#ffd166";
        ctx.font = "bold 9px sans-serif";
        ctx.fillText("?", -15, -23);

        // Thân áo kẻ sọc đen trắng
        ctx.beginPath();
        ctx.roundRect(-6, -28, 14, 20, [3, 3, 2, 2]);
        ctx.fillStyle = "#ffffff";
        ctx.fill();

        ctx.fillStyle = "#1e1e1e";
        ctx.fillRect(-6, -24, 14, 3);
        ctx.fillRect(-6, -18, 14, 3);
        ctx.fillRect(-6, -12, 14, 3);

        // Chân bước rón rén hoặc chạy hoảng loạn
        ctx.strokeStyle = "#1a1a1a";
        ctx.lineWidth = 3.2;
        ctx.lineCap = "round";

        if (thief.state === "fleeing") {
          ctx.beginPath();
          ctx.moveTo(-2, -8);
          ctx.lineTo(-7 + runStep, 2);
          ctx.moveTo(4, -8);
          ctx.lineTo(8 - runStep, 2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(-2, -8);
          ctx.lineTo(-4, 0 + sneakStep);
          ctx.moveTo(4, -8);
          ctx.lineTo(6, 0 - sneakStep);
          ctx.stroke();
        }

        // Đầu & Mũ len đen (Beanie)
        ctx.beginPath();
        ctx.arc(2, -34, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = "#ffd6a5";
        ctx.fill();

        // Mũ len đen
        ctx.beginPath();
        ctx.arc(2, -37, 7.8, Math.PI, 0);
        ctx.fillStyle = "#111111";
        ctx.fill();

        // Mặt nạ đen (Eye Mask)
        ctx.fillStyle = "#111111";
        ctx.beginPath();
        ctx.roundRect(-2, -36, 11, 4.5, [2, 2, 2, 2]);
        ctx.fill();

        // Mắt le lói sau mặt nạ
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(1, -34, 1, 0, Math.PI * 2);
        ctx.arc(6, -34, 1, 0, Math.PI * 2);
        ctx.fill();

        // Bong bóng thoại
        if (thief.bubbleText) {
          ctx.save();
          if (thief.state === "fleeing") ctx.scale(-1, 1);
          ctx.fillStyle = "#ffffff";
          ctx.strokeStyle = "#222222";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(-25, -60, 78, 17, [4, 4, 4, 4]);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#111111";
          ctx.font = "bold 9px sans-serif";
          ctx.fillText(thief.bubbleText, -20, -48);
          ctx.restore();
        }

        ctx.restore();
      }
    }

    // Vị trí đích đến khi chó & mèo đi lại sum vầy cạnh bạn nam
    drawPets({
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
    });

    // I. SƯƠNG MÙ TẦNG TRUNG (MID FOG)
    // ==========================================
    if (isFogMode) {
      for (let i = 0; i < fogPuffs.length; i++) {
        const puff = fogPuffs[i];
        if (puff.layer !== "mid") continue;

        puff.x += puff.speedX * (totalWind * 0.7) * frameScale;
        if (puff.x > width + puff.radiusX) {
          puff.x = -puff.radiusX;
          puff.y = height * 0.25 + Math.random() * (height * 0.55);
        }
        drawFogPuff(puff);
      }
    }

    // --- GIỌT NƯỚC MƯA NHỎ GIỌT TỪ TÁN CÂY (DRIPS) ---
    if (isRainMode) {
      for (let i = drips.length - 1; i >= 0; i--) {
        const d = drips[i];
        d.y += d.speedY * frameScale;
        d.speedY += 0.16 * frameScale;
        d.alpha -= 0.012 * frameScale;

        ctx.beginPath();
        ctx.arc(d.x, d.y, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(190, 225, 255, ${Math.max(0, d.alpha)})`;
        ctx.fill();

        if (d.y > height - 10 || d.alpha <= 0) {
          drips.splice(i, 1);
        }
      }
    }

    // --- ĐOM ĐÓM BAY QUANH CÂY (BAN ĐÊM) ---
    if (effectiveNight && !isStormMode) {
      for (let i = 0; i < fireflies.length; i++) {
        const ff = fireflies[i];
        ff.x += (ff.speedX + Math.sin(time + i) * 0.35) * frameScale;
        ff.y += (ff.speedY + Math.cos(time + i) * 0.35) * frameScale;

        const glowAlpha = ff.baseAlpha * (0.4 + Math.sin(time * 3 + ff.phase) * 0.6);
        const fGrad = ctx.createRadialGradient(ff.x, ff.y, 0, ff.x, ff.y, ff.radius * 4.5);
        fGrad.addColorStop(0, `rgba(215, 255, 140, ${glowAlpha})`);
        fGrad.addColorStop(0.5, `rgba(160, 240, 90, ${glowAlpha * 0.4})`);
        fGrad.addColorStop(1, "rgba(160, 240, 90, 0)");

        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.arc(ff.x, ff.y, ff.radius * 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // --- LÁ RỤNG BAY THEO GIÓ ---
    for (let i = 0; i < leaves.length; i++) {
      const lf = leaves[i];
      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(lf.rotation);

      // Hình dáng chiếc lá nhọn tự nhiên có cuống và gân lá
      ctx.fillStyle = lf.color;
      ctx.beginPath();
      ctx.moveTo(-lf.size * 1.5, 0);
      ctx.quadraticCurveTo(0, -lf.size * 0.85, lf.size * 1.5, 0);
      ctx.quadraticCurveTo(0, lf.size * 0.85, -lf.size * 1.5, 0);
      ctx.fill();

      // Gân lá mảnh
      ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(-lf.size * 1.4, 0);
      ctx.lineTo(lf.size * 1.3, 0);
      ctx.stroke();

      ctx.restore();

      lf.x += (lf.speedX + totalWind * (isStormMode ? 3.0 : 1.6)) * frameScale;
      lf.y += (lf.speedY + Math.sin(time * 2 + i) * (isStormMode ? 1.5 : 0.6)) * frameScale;
      lf.rotation += lf.rotSpeed * totalWind * frameScale;

      if (lf.x > width + 80 || lf.y > height + 20) {
        lf.x = treeBaseX + (Math.random() - 0.3) * 160;
        lf.y = groundBaseY - 350 * treeScale + (Math.random() - 0.5) * 120;
      }
    }

    // --- MƯA RƠI & SPLASH THEO CƯỜNG ĐỘ ---
    if (isRainMode) {
      ctx.lineWidth = isStormMode
        ? 2.2
        : rainIntensity === "light"
          ? 1.0
          : rainIntensity === "medium"
            ? 1.4
            : 1.8;
      ctx.lineCap = "round";

      for (let i = 0; i < rainDrops.length; i++) {
        const drop = rainDrops[i];
        ctx.beginPath();
        ctx.strokeStyle = isStormMode
          ? `rgba(180, 215, 255, ${drop.opacity * 0.9})`
          : effectiveDay
            ? `rgba(110, 150, 195, ${drop.opacity})`
            : `rgba(195, 225, 255, ${drop.opacity})`;
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x + drop.length * windAngle, drop.y + drop.length);
        ctx.stroke();

        drop.x += drop.speed * windAngle * frameScale;
        drop.y += drop.speed * frameScale;

        if (drop.y > height - 12) {
          const maxSplashes = isStormMode ? 32 : 20;
          if (
            splashes.length < maxSplashes &&
            Math.random() < 1 - Math.pow(1 - (isStormMode ? 0.5 : 0.35), frameScale)
          ) {
            splashes.push({
              x: drop.x,
              y: height - 8 + Math.random() * 6,
              radius: 1,
              maxRadius: isStormMode
                ? 7 + Math.random() * 8
                : rainIntensity === "light"
                  ? 3 + Math.random() * 3
                  : 5 + Math.random() * 6,
              opacity: 0.7,
            });
          }
          drop.y = -drop.length - Math.random() * 50;
          drop.x = Math.random() * (width + 500) - 250;
        }
      }

      for (let i = splashes.length - 1; i >= 0; i--) {
        const s = splashes[i];
        s.radius += (isStormMode ? 0.7 : 0.5) * frameScale;
        s.opacity -= 0.038 * frameScale;
        if (s.opacity <= 0) {
          splashes.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, s.radius * 2.2, s.radius * 0.75, 0, 0, Math.PI * 2);
        ctx.strokeStyle = isStormMode
          ? `rgba(190, 225, 255, ${s.opacity * 0.75})`
          : effectiveDay
            ? `rgba(125, 165, 205, ${s.opacity * 0.6})`
            : `rgba(205, 230, 255, ${s.opacity * 0.55})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // ==========================================
    // J. SƯƠNG LÀ LÀ MẶT ĐẤT & TIỀN CẢNH (GROUND & FOREGROUND FOG)
    // ==========================================
    if (isFogMode) {
      drawGroundMist(0, height - 170, 32, 0.35, 0.45);
      drawGroundMist(1, height - 120, 24, 0.55, 0.55);
      drawGroundMist(2, height - 60, 18, 0.75, 0.65);

      for (let i = 0; i < fogPuffs.length; i++) {
        const puff = fogPuffs[i];
        if (puff.layer !== "front") continue;

        puff.x += puff.speedX * (totalWind * 0.85) * frameScale;
        if (puff.x > width + puff.radiusX) {
          puff.x = -puff.radiusX;
          puff.y = height * 0.42 + Math.random() * (height * 0.55);
        }
        drawFogPuff(puff);
      }

      for (let i = 0; i < mistParticles.length; i++) {
        const mp = mistParticles[i];
        mp.x += mp.speedX * (totalWind * 0.7) * frameScale;
        mp.y += (mp.speedY + Math.sin(time * 1.5 + mp.phase) * 0.35) * frameScale;

        if (mp.x > width + 40) {
          mp.x = -40;
          mp.y = Math.random() * height;
        }

        const pAlpha = mp.alpha * (0.8 + Math.sin(time * 2 + mp.phase) * 0.2);
        const colorPrefix = effectiveNight ? "190, 215, 245" : "240, 248, 255";
        ctx.beginPath();
        ctx.arc(mp.x, mp.y, mp.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${colorPrefix}, ${pAlpha})`;
        ctx.fill();
      }
    }

    // ==========================================
    // L. TIỀN CẢNH SIÊU GẦN TẠO HIỆU ỨNG CHIỀU SÂU ĐIỆN ẢNH (CINEMATIC DEPTH OF FIELD)
    // ==========================================
    ctx.save();
    const dofGrassColor = effectiveDay ? "rgba(35, 75, 45, 0.38)" : "rgba(12, 26, 16, 0.48)";
    ctx.fillStyle = dofGrassColor;

    // Góc trái dưới (Left foreground vignette blades)
    for (let g = 0; g < 7; g++) {
      const gx = -8 + g * 8;
      const gSway = Math.sin(time * 2.2 + g) * 3;
      const gH = 32 + Math.sin(g * 1.7) * 12;
      ctx.beginPath();
      ctx.moveTo(gx - 3, height);
      ctx.quadraticCurveTo(gx + gSway * 0.5, height - gH * 0.6, gx + gSway, height - gH);
      ctx.quadraticCurveTo(gx + 4 + gSway * 0.4, height - gH * 0.5, gx + 4, height);
      ctx.closePath();
      ctx.fill();
    }

    // Góc phải dưới (Right foreground vignette blades)
    for (let g = 0; g < 7; g++) {
      const gx = width - 48 + g * 8;
      const gSway = Math.sin(time * 2.2 + g * 1.3) * 3;
      const gH = 30 + Math.cos(g * 1.5) * 10;
      ctx.beginPath();
      ctx.moveTo(gx - 3, height);
      ctx.quadraticCurveTo(gx + gSway * 0.5, height - gH * 0.6, gx + gSway, height - gH);
      ctx.quadraticCurveTo(gx + 4 + gSway * 0.4, height - gH * 0.5, gx + 4, height);
      ctx.closePath();
      ctx.fill();
    }

    // Hạt bụi ánh sáng lung linh lơ lửng gần ống kính (Cinematic Bokeh Light Motes)
    for (let b = 0; b < 6; b++) {
      const bSpeed = 0.25 + b * 0.08;
      const bx = ((time * 20 * bSpeed + b * 180) % (width + 60)) - 30;
      const by = height * 0.4 + Math.sin(time * 1.8 + b * 1.7) * 45 + ((b * 80) % (height * 0.5));
      const bRadius = 2.2 + Math.sin(time * 2 + b) * 1.2;
      const bAlpha = 0.25 + Math.sin(time * 2.5 + b) * 0.15;

      ctx.beginPath();
      ctx.arc(bx, by, Math.max(1, bRadius), 0, Math.PI * 2);
      ctx.fillStyle = effectiveDay
        ? `rgba(255, 245, 210, ${bAlpha})`
        : `rgba(180, 225, 255, ${bAlpha})`;
      ctx.fill();
    }

    ctx.restore();
    if (!still) animationFrameId = requestAnimationFrame(render);
  };

  /** Vẽ lại một lần khi đang tĩnh; duy trì đúng một RAF khi đang chạy. */
  function invalidate() {
    if (disposed || document.hidden) return;
    cancelAnimationFrame(animationFrameId);
    clock.reset();
    lastPaint = -Infinity;
    animationFrameId = requestAnimationFrame(render);
  }
  /** Theo dõi tùy chọn hệ điều hành ngay khi đang mở trang. */
  const handleMotion = () => {
    reducedMotion = motionMedia.matches;
    invalidate();
  };
  /** Dừng scheduling khi tab ẩn; bỏ thời gian ẩn khi quay lại. */
  const handleVisibility = () => {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = 0;
    clock.reset();
    if (!document.hidden) invalidate();
  };
  motionMedia.addEventListener("change", handleMotion);
  document.addEventListener("visibilitychange", handleVisibility);
  invalidate();
  return {
    invalidate,
    /** Dừng RAF và gỡ mọi observer/listener của renderer. */
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      canvas.removeEventListener("click", handleCanvasClick);
      motionMedia.removeEventListener("change", handleMotion);
      document.removeEventListener("visibilitychange", handleVisibility);
    },
  };
}
