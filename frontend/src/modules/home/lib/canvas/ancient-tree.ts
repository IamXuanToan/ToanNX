/** Tham số vẽ cây cổ thụ phong cách Studio Ghibli ở góc trái sân. */
export interface AncientTreeParams {
  treeBaseX: number;
  groundBaseY: number;
  treeScale: number;
  time: number;
  totalWind: number;
  gustFactor: number;
  baseWindFactor: number;
  effectiveDay: boolean;
  effectiveNight: boolean;
  isStormMode: boolean;
  isRainMode: boolean;
  activeEffect: "rain" | "storm" | "sunny" | "fog" | "night";
  onRainDrip?: (x: number, y: number) => void;
}

/** Tọa độ điểm cuối cành cây dùng để gắn các cụm lá thật. */
interface LeafAnchor {
  x: number;
  y: number;
  radius: number;
  sunWeight: number;
}

/** Cặp canvas đệm cho thân cây và tán lá theo từng chế độ thời tiết. */
interface CachedTreeSprites {
  themeKey: string;
  width: number;
  height: number;
  originX: number;
  originY: number;
  trunkCanvas: HTMLCanvasElement;
  foliageBackCanvas: HTMLCanvasElement;
  foliageFrontCanvas: HTMLCanvasElement;
  dripAnchors: Array<{ x: number; y: number }>;
}

/** Bảng màu của cây theo chế độ thời tiết. */
interface TreePalette {
  barkDark: string;
  barkMid: string;
  barkLight: string;
  barkCrevice: string;
  mossColor: string;
  leafShadow: string;
  leafDeep: string;
  leafMid: string;
  leafLight: string;
  leafSunTip: string;
  appleDark: string;
  appleMid: string;
  appleHighlight: string;
}

let cachedSprites: CachedTreeSprites | null = null;

/**
 * Bộ sinh số giả ngẫu nhiên có seed cố định (`mulberry32`) để hình dáng cây nhất quán mọi frame.
 *
 * @param seed - Giá trị seed khởi tạo.
 * @returns Hàm trả về số thực trong `[0, 1)`.
 */
function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Lấy bảng màu vỏ cây, rêu và 5 sắc độ lá theo chế độ thời tiết.
 *
 * @param params - Thông tin ngày/đêm/mưa/bão/nắng.
 * @returns Bảng màu `TreePalette`.
 */
function resolveTreePalette(
  params: Pick<AncientTreeParams, "isStormMode" | "effectiveNight" | "activeEffect">,
): TreePalette {
  if (params.isStormMode) {
    return {
      barkDark: "#1c100b",
      barkMid: "#301b11",
      barkLight: "#45291a",
      barkCrevice: "rgba(12, 6, 4, 0.6)",
      mossColor: "rgba(32, 64, 36, 0.7)",
      leafShadow: "#0c1b10",
      leafDeep: "#152d1a",
      leafMid: "#224628",
      leafLight: "#315f38",
      leafSunTip: "#427848",
      appleDark: "#5e1116",
      appleMid: "#8c1d24",
      appleHighlight: "#b54148",
    };
  }
  if (params.effectiveNight) {
    return {
      barkDark: "#130b07",
      barkMid: "#22150e",
      barkLight: "#332015",
      barkCrevice: "rgba(8, 4, 2, 0.65)",
      mossColor: "rgba(22, 48, 28, 0.65)",
      leafShadow: "#08140c",
      leafDeep: "#102516",
      leafMid: "#193a21",
      leafLight: "#24502d",
      leafSunTip: "#32663c",
      appleDark: "#450d12",
      appleMid: "#6b151c",
      appleHighlight: "#96333b",
    };
  }
  if (params.activeEffect === "sunny") {
    return {
      barkDark: "#3a2114",
      barkMid: "#5b3520",
      barkLight: "#825032",
      barkCrevice: "rgba(38, 19, 10, 0.45)",
      mossColor: "rgba(74, 134, 58, 0.72)",
      leafShadow: "#1b4322",
      leafDeep: "#2c6330",
      leafMid: "#43883f",
      leafLight: "#65ac48",
      leafSunTip: "#8ecc54",
      appleDark: "#9b1b24",
      appleMid: "#e63946",
      appleHighlight: "#ff8fa3",
    };
  }
  return {
    barkDark: "#361e12",
    barkMid: "#54311e",
    barkLight: "#76472c",
    barkCrevice: "rgba(35, 18, 9, 0.45)",
    mossColor: "rgba(66, 122, 54, 0.7)",
    leafShadow: "#183b1f",
    leafDeep: "#27582c",
    leafMid: "#3c7a3b",
    leafLight: "#5a9c46",
    leafSunTip: "#78ba52",
    appleDark: "#8f1922",
    appleMid: "#d9323f",
    appleHighlight: "#ff8599",
  };
}

/**
 * Vẽ một quả táo chín căng mọng với cuống nhỏ, lá xanh nhỏ và đốm sáng phản chiếu.
 *
 * @param ctx - Ngữ cảnh vẽ Canvas 2D.
 * @param ax - Tọa độ X tâm quả táo.
 * @param ay - Tọa độ Y tâm quả táo.
 * @param radius - Bán kính quả táo.
 * @param palette - Bảng màu hiện tại của cây.
 */
function drawAppleFruit(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  radius: number,
  palette: TreePalette,
): void {
  ctx.save();
  ctx.translate(ax, ay);

  // Bóng đổ nhẹ lên tán lá phía sau
  ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
  ctx.beginPath();
  ctx.ellipse(1.2, radius * 0.35, radius * 1.02, radius * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();

  // Thân quả táo tròn hơi thuôn dưới
  const grad = ctx.createRadialGradient(
    -radius * 0.32,
    -radius * 0.32,
    radius * 0.12,
    0,
    0,
    radius * 1.1,
  );
  grad.addColorStop(0, palette.appleHighlight);
  grad.addColorStop(0.35, palette.appleMid);
  grad.addColorStop(1, palette.appleDark);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(-radius * 0.16, 0, radius * 0.88, Math.PI * 0.5, Math.PI * 1.85);
  ctx.arc(radius * 0.16, 0, radius * 0.88, Math.PI * 1.15, Math.PI * 0.5);
  ctx.closePath();
  ctx.fill();

  // Đốm sáng bóng trên vỏ táo
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.beginPath();
  ctx.ellipse(-radius * 0.36, -radius * 0.32, radius * 0.22, radius * 0.13, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Cuống nhỏ & 1 chiếc lá xanh gắn cuống
  ctx.strokeStyle = palette.barkDark;
  ctx.lineWidth = Math.max(1.1, radius * 0.18);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.72);
  ctx.quadraticCurveTo(radius * 0.15, -radius * 1.15, radius * 0.3, -radius * 1.25);
  ctx.stroke();

  ctx.fillStyle = palette.leafLight;
  ctx.beginPath();
  ctx.ellipse(radius * 0.45, -radius * 1.05, radius * 0.38, radius * 0.2, -0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Vẽ một chiếc lá thật có cuống nhọn hai đầu bằng đường cong Bezier.
 *
 * @param ctx - Ngữ cảnh vẽ Canvas 2D.
 * @param x - Tọa độ X tâm lá.
 * @param y - Tọa độ Y tâm lá.
 * @param len - Chiều dài lá.
 * @param wid - Chiều rộng lá.
 * @param angle - Góc xoay (radian).
 * @param color - Màu tô lá.
 */
function drawLeafShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  wid: number,
  angle: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-len * 0.5, 0);
  ctx.quadraticCurveTo(0, -wid, len * 0.5, 0);
  ctx.quadraticCurveTo(0, wid, -len * 0.5, 0);
  ctx.fill();
  ctx.restore();
}

/**
 * Vẽ cây nấm nhỏ màu đỏ chấm trắng mọc dưới gốc cây.
 *
 * @param ctx - Ngữ cảnh vẽ Canvas 2D.
 * @param mx - Tọa độ X gốc nấm.
 * @param my - Tọa độ Y gốc nấm.
 * @param size - Bán kính mũ nấm.
 */
function drawTreeMushroom(
  ctx: CanvasRenderingContext2D,
  mx: number,
  my: number,
  size: number,
): void {
  ctx.save();
  ctx.fillStyle = "#e9ecef";
  ctx.beginPath();
  ctx.roundRect(mx - size * 0.24, my - size * 0.85, size * 0.48, size * 0.9, 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(mx, my - size * 0.8, size, Math.PI, 0);
  ctx.fillStyle = "#e63946";
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(mx - size * 0.38, my - size * 1.1, size * 0.2, 0, Math.PI * 2);
  ctx.arc(mx + size * 0.34, my - size * 1.05, size * 0.18, 0, Math.PI * 2);
  ctx.arc(mx, my - size * 1.35, size * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Vẽ hệ thống cành cây phân nhánh đệ quy 4 cấp và thu thập các điểm neo tán lá.
 *
 * @param ctx - Ngữ cảnh vẽ Canvas 2D.
 * @param x - Tọa độ X điểm bắt đầu cành.
 * @param y - Tọa độ Y điểm bắt đầu cành.
 * @param angle - Góc vươn của cành (radian).
 * @param length - Chiều dài đoạn cành.
 * @param thickness - Độ dày đoạn cành.
 * @param depth - Cấp đệ quy còn lại.
 * @param palette - Bảng màu vỏ cây.
 * @param rand - Bộ sinh số ngẫu nhiên có seed.
 * @param anchors - Mảng lưu điểm gắn cụm lá.
 */
function drawRecursiveBranch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  length: number,
  thickness: number,
  depth: number,
  palette: TreePalette,
  rand: () => number,
  anchors: LeafAnchor[],
): void {
  const bend = (rand() - 0.5) * 0.25;
  const midX = x + Math.cos(angle + bend) * (length * 0.52);
  const midY = y + Math.sin(angle + bend) * (length * 0.52);
  const endX = x + Math.cos(angle) * length;
  const endY = y + Math.sin(angle) * length;

  // Thân cành chính vẽ thuôn dần (tapered polygon) để khớp tự nhiên
  const perp = angle + Math.PI / 2;
  const rStart = thickness * 0.52;
  const rEnd = Math.max(0.8, thickness * 0.34);

  const grad = ctx.createLinearGradient(
    x - Math.cos(perp) * rStart,
    y - Math.sin(perp) * rStart,
    x + Math.cos(perp) * rStart,
    y + Math.sin(perp) * rStart,
  );
  grad.addColorStop(0, palette.barkLight);
  grad.addColorStop(0.55, palette.barkMid);
  grad.addColorStop(1, palette.barkDark);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(perp) * rStart, y - Math.sin(perp) * rStart);
  ctx.quadraticCurveTo(
    midX - Math.cos(perp) * ((rStart + rEnd) * 0.5),
    midY - Math.sin(perp) * ((rStart + rEnd) * 0.5),
    endX - Math.cos(perp) * rEnd,
    endY - Math.sin(perp) * rEnd,
  );
  ctx.lineTo(endX + Math.cos(perp) * rEnd, endY + Math.sin(perp) * rEnd);
  ctx.quadraticCurveTo(
    midX + Math.cos(perp) * ((rStart + rEnd) * 0.5),
    midY + Math.sin(perp) * ((rStart + rEnd) * 0.5),
    x + Math.cos(perp) * rStart,
    y + Math.sin(perp) * rStart,
  );
  ctx.closePath();
  ctx.fill();

  if (depth <= 2) {
    // Tính trọng số đón nắng (cao & lệch trái nhận nhiều nắng hơn)
    const sunWeight = Math.max(0, Math.min(1, (-endY - 190) / 230 + (-endX + 40) / 420));
    anchors.push({
      x: endX,
      y: endY,
      radius: depth === 0 ? 40 : depth === 1 ? 46 : 36,
      sunWeight,
    });
  }

  if (depth <= 0) return;

  const childCount = depth >= 3 ? 3 : 2;
  for (let i = 0; i < childCount; i++) {
    const spreadBase = childCount === 3 ? (i - 1) * 0.52 : i === 0 ? -0.44 : 0.42;
    const childAngle = angle + spreadBase + (rand() - 0.5) * 0.18;
    const childLen = length * (0.68 + rand() * 0.14);
    const childThick = Math.max(1.6, thickness * 0.64);

    drawRecursiveBranch(
      ctx,
      endX,
      endY,
      childAngle,
      childLen,
      childThick,
      depth - 1,
      palette,
      rand,
      anchors,
    );
  }
}

/**
 * Rải các cụm lá thật chi tiết quanh điểm neo của cành cây, phân tầng bóng tối & ánh sáng.
 *
 * @param backCtx - Canvas tầng lá nền (nằm sau cành).
 * @param frontCtx - Canvas tầng lá trước (che phủ & đón nắng).
 * @param anchors - Danh sách điểm neo đầu cành.
 * @param palette - Bảng màu 5 sắc độ lá.
 * @param rand - Bộ sinh số ngẫu nhiên có seed.
 */
function paintDetailedFoliage(
  backCtx: CanvasRenderingContext2D,
  frontCtx: CanvasRenderingContext2D,
  anchors: LeafAnchor[],
  palette: TreePalette,
  rand: () => number,
): void {
  // 1. Tầng lá bóng sâu phía sau cành (rậm rạp tạo khối dày)
  for (const a of anchors) {
    const count = 52;
    for (let i = 0; i < count; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = Math.pow(rand(), 0.65) * a.radius * 1.22;
      const lx = a.x + Math.cos(ang) * dist;
      const ly = a.y + Math.sin(ang) * (dist * 0.82) + 6;
      const len = 12.5 + rand() * 8;
      const wid = 5.2 + rand() * 3.4;
      const rot = ang + (rand() - 0.5) * 0.8;
      const color = rand() > 0.45 ? palette.leafShadow : palette.leafDeep;
      drawLeafShape(backCtx, lx, ly, len, wid, rot, color);
    }
  }

  // 2. Tầng lá trung gian phía trước cành (sum suê đan xen nhiều lớp)
  for (const a of anchors) {
    const count = 58;
    for (let i = 0; i < count; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = Math.pow(rand(), 0.68) * a.radius;
      const lx = a.x + Math.cos(ang) * dist;
      const ly = a.y + Math.sin(ang) * (dist * 0.78);
      const len = 10.5 + rand() * 7;
      const wid = 4.6 + rand() * 2.8;
      const rot = ang + (rand() - 0.5) * 1.1;

      const shadeRoll = rand() + a.sunWeight * 0.35;
      const color =
        shadeRoll > 0.92
          ? palette.leafLight
          : shadeRoll > 0.42
            ? palette.leafMid
            : palette.leafDeep;

      drawLeafShape(frontCtx, lx, ly, len, wid, rot, color);
    }
  }

  // 3. Tầng lá ngọn đón nắng vàng-lục ở phần đỉnh và rìa trái trên
  for (const a of anchors) {
    if (a.sunWeight < 0.22) continue;
    const highlightCount = Math.round(16 + a.sunWeight * 18);
    for (let i = 0; i < highlightCount; i++) {
      const ang = -Math.PI * 0.95 + rand() * Math.PI * 0.9;
      const dist = rand() * a.radius * 0.88;
      const lx = a.x - 4 + Math.cos(ang) * dist;
      const ly = a.y - 6 + Math.sin(ang) * (dist * 0.74);
      const len = 9 + rand() * 5.5;
      const wid = 3.8 + rand() * 2.2;
      const rot = ang + (rand() - 0.5) * 0.7;
      const color = rand() > 0.42 ? palette.leafSunTip : palette.leafLight;
      drawLeafShape(frontCtx, lx, ly, len, wid, rot, color);
    }
  }

  // 4. Quả táo chín đỏ căng mọng rải đều trong tán lá (cùng 1 vài lá phủ nhẹ phía trên)
  for (let i = 0; i < anchors.length; i++) {
    const a = anchors[i];
    if (i % 2 !== 0 && rand() > 0.55) continue;
    const fruitCount = rand() > 0.5 ? 2 : 1;
    for (let f = 0; f < fruitCount; f++) {
      const ang = rand() * Math.PI * 2;
      const dist = 6 + rand() * (a.radius * 0.65);
      const ax = a.x + Math.cos(ang) * dist;
      const ay = a.y + Math.sin(ang) * (dist * 0.7) + 4;
      const radius = 5.4 + rand() * 2.2;
      drawAppleFruit(frontCtx, ax, ay, radius, palette);
    }
  }
}

/**
 * Tạo và lưu bộ Offscreen Canvas sắc nét cho cây cổ thụ theo chế độ thời tiết.
 *
 * @param themeKey - Khóa định danh chế độ màu hiện tại.
 * @param palette - Bảng màu tương ứng.
 * @returns Bộ `CachedTreeSprites` gồm thân cây và 2 lớp tán lá.
 */
function buildTreeSprites(themeKey: string, palette: TreePalette): CachedTreeSprites {
  const width = 580;
  const height = 580;
  const originX = 280;
  const originY = 520;
  const scale = 2; // Render 2x để giữ độ sắc nét trên màn hình Retina/4K

  /**
   * Khởi tạo một Offscreen Canvas 2x đã canh tâm gốc cây.
   *
   * @returns Cặp `{ canvas, ctx }`.
   */
  const createLayer = () => {
    const c = document.createElement("canvas");
    c.width = width * scale;
    c.height = height * scale;
    const lctx = c.getContext("2d");
    if (lctx) {
      lctx.scale(scale, scale);
      lctx.translate(originX, originY);
    }
    return { canvas: c, ctx: lctx };
  };

  const trunkLayer = createLayer();
  const backLayer = createLayer();
  const frontLayer = createLayer();
  const rand = createSeededRandom(20261202);
  const anchors: LeafAnchor[] = [];

  if (trunkLayer.ctx && backLayer.ctx && frontLayer.ctx) {
    const tctx = trunkLayer.ctx;

    // 1. Bóng đổ mềm trên thảm cỏ
    tctx.fillStyle = "rgba(0, 0, 0, 0.2)";
    tctx.beginPath();
    tctx.ellipse(2, 12, 118, 16, 0, 0, Math.PI * 2);
    tctx.fill();

    // 2. Gốc rễ uốn cong tự nhiên cắm vào đất
    tctx.lineCap = "round";
    const rootDefs = [
      { sx: -16, sy: 0, cx: -48, cy: 11, ex: -96, ey: 18, w: 12 },
      { sx: 18, sy: 0, cx: 52, cy: 12, ex: 108, ey: 19, w: 12 },
      { sx: -8, sy: 2, cx: -28, cy: 18, ex: -62, ey: 24, w: 8 },
      { sx: 8, sy: 2, cx: 34, cy: 18, ex: 72, ey: 23, w: 8.5 },
    ];
    for (const r of rootDefs) {
      tctx.strokeStyle = palette.barkDark;
      tctx.lineWidth = r.w;
      tctx.beginPath();
      tctx.moveTo(r.sx, r.sy);
      tctx.quadraticCurveTo(r.cx, r.cy, r.ex, r.ey);
      tctx.stroke();

      tctx.strokeStyle = palette.barkMid;
      tctx.lineWidth = r.w * 0.45;
      tctx.beginPath();
      tctx.moveTo(r.sx, r.sy - 1);
      tctx.quadraticCurveTo(r.cx, r.cy - 1, r.ex * 0.85, r.ey - 1.5);
      tctx.stroke();
    }

    // 3. Thân chính có độ cong hữu cơ & nở gốc (Root Flare)
    const trunkGrad = tctx.createLinearGradient(-38, 0, 42, 0);
    trunkGrad.addColorStop(0, palette.barkLight);
    trunkGrad.addColorStop(0.28, palette.barkMid);
    trunkGrad.addColorStop(0.78, palette.barkDark);
    trunkGrad.addColorStop(1, palette.barkDark);

    tctx.fillStyle = trunkGrad;
    tctx.beginPath();
    tctx.moveTo(-42, 8);
    tctx.bezierCurveTo(-24, -45, -24, -125, -18, -205);
    tctx.lineTo(14, -205);
    tctx.bezierCurveTo(22, -125, 24, -45, 44, 8);
    tctx.closePath();
    tctx.fill();

    // Nét nứt vỏ cây ngắn tự nhiên theo độ cong thân
    tctx.strokeStyle = palette.barkCrevice;
    tctx.lineCap = "round";
    for (let i = 0; i < 24; i++) {
      const bx = (rand() - 0.5) * 32;
      const by = -12 - rand() * 175;
      const bh = 16 + rand() * 28;
      tctx.lineWidth = 0.9 + rand() * 1.1;
      tctx.beginPath();
      tctx.moveTo(bx, by);
      tctx.quadraticCurveTo(
        bx + (rand() - 0.5) * 5,
        by - bh * 0.5,
        bx + (rand() - 0.5) * 3,
        by - bh,
      );
      tctx.stroke();
    }

    // Rêu xanh lốm đốm tự nhiên quanh gốc rễ
    tctx.fillStyle = palette.mossColor;
    for (let m = 0; m < 14; m++) {
      const mx = (rand() - 0.5) * 58;
      const my = 2 - rand() * 22;
      tctx.beginPath();
      tctx.arc(mx, my, 2 + rand() * 3.5, 0, Math.PI * 2);
      tctx.fill();
    }

    // Hốc cây nhỏ gọn tự nhiên
    tctx.beginPath();
    tctx.ellipse(-4, -126, 6, 10, -0.06, 0, Math.PI * 2);
    tctx.fillStyle = "#160c07";
    tctx.fill();
    tctx.strokeStyle = palette.barkLight;
    tctx.lineWidth = 1.2;
    tctx.stroke();

    // Nấm mọc dưới gốc cây & vài quả táo rụng trên cỏ
    drawTreeMushroom(tctx, -46, 5, 5);
    drawTreeMushroom(tctx, -54, 6, 3.6);
    drawTreeMushroom(tctx, 42, 6, 4.4);
    drawAppleFruit(tctx, -28, 12, 5.2, palette);
    drawAppleFruit(tctx, 64, 11, 5.0, palette);

    // 4. Phân nhánh 4 cấp vươn rộng vào tán lá (gọn vào trong để tán lá rậm che kín chạc nhánh)
    drawRecursiveBranch(tctx, -8, -195, -2.25, 68, 15, 3, palette, rand, anchors);
    drawRecursiveBranch(tctx, -3, -200, -1.78, 76, 16, 3, palette, rand, anchors);
    drawRecursiveBranch(tctx, 3, -200, -1.38, 76, 16, 3, palette, rand, anchors);
    drawRecursiveBranch(tctx, 8, -195, -0.88, 68, 15, 3, palette, rand, anchors);

    // Điểm neo bổ sung vùng chạc dưới tán để lá phủ rậm che kín 4 nhánh chính
    anchors.push(
      { x: -72, y: -222, radius: 50, sunWeight: 0.15 },
      { x: -24, y: -225, radius: 54, sunWeight: 0.2 },
      { x: 26, y: -225, radius: 54, sunWeight: 0.2 },
      { x: 74, y: -222, radius: 50, sunWeight: 0.15 },
      { x: 0, y: -255, radius: 58, sunWeight: 0.35 },
    );

    // 5. Vẽ tán lá thật (2 lớp trước/sau cành)
    paintDetailedFoliage(backLayer.ctx, frontLayer.ctx, anchors, palette, rand);
  }

  return {
    themeKey,
    width,
    height,
    originX,
    originY,
    trunkCanvas: trunkLayer.canvas,
    foliageBackCanvas: backLayer.canvas,
    foliageFrontCanvas: frontLayer.canvas,
    dripAnchors: anchors.slice(0, 10).map((a) => ({ x: a.x, y: a.y })),
  };
}

/**
 * Vẽ cây cổ thụ chi tiết cao bằng Offscreen Canvas cache, giữ hiệu năng 60 FPS ổn định
 * và lắc nhẹ theo gió thực tế.
 *
 * @param ctx - Ngữ cảnh vẽ Canvas 2D.
 * @param params - Tham số vị trí, kích thước, thời gian và thời tiết.
 */
export function drawAncientTree(ctx: CanvasRenderingContext2D, params: AncientTreeParams): void {
  const {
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
    onRainDrip,
  } = params;

  const themeKey = `${activeEffect}_${effectiveNight ? "night" : "day"}_${isStormMode ? "storm" : "calm"}`;
  if (!cachedSprites || cachedSprites.themeKey !== themeKey) {
    const palette = resolveTreePalette({ isStormMode, effectiveNight, activeEffect });
    cachedSprites = buildTreeSprites(themeKey, palette);
  }

  const trunkSway =
    Math.sin(time * (isStormMode ? 1.8 : 1.1)) * (isStormMode ? 0.032 : 0.014) * totalWind +
    gustFactor * (isStormMode ? 0.065 : 0.03) * baseWindFactor;
  const canopySwayX =
    Math.sin(time * 2.0) * (isStormMode ? 4 : 2) * totalWind + gustFactor * (isStormMode ? 6 : 3);
  const canopySwayY = Math.cos(time * 2.3) * (isStormMode ? 2.5 : 1.2) * totalWind;

  ctx.save();
  ctx.translate(treeBaseX, groundBaseY + 6);
  ctx.scale(treeScale, treeScale);

  // Thảm cỏ đung đưa nhẹ dưới gốc cây
  for (let g = 0; g < 26; g++) {
    const gx = -98 + g * 7.8;
    const gLen = 11 + Math.sin(g * 1.7) * 5;
    const gBend = Math.sin(time * 2.8 + g) * 3.2 * totalWind + totalWind * 2;
    ctx.beginPath();
    ctx.strokeStyle = isStormMode
      ? "rgba(30, 65, 40, 0.85)"
      : effectiveDay
        ? g % 2 === 0
          ? "rgba(62, 138, 68, 0.85)"
          : "rgba(96, 172, 74, 0.75)"
        : "rgba(30, 68, 40, 0.8)";
    ctx.lineWidth = 1.6;
    ctx.moveTo(gx, 5);
    ctx.quadraticCurveTo(gx + gBend * 0.5, 5 - gLen * 0.6, gx + gBend, 5 - gLen);
    ctx.stroke();
  }

  ctx.rotate(trunkSway);

  // Tầng lá sau (bóng tối tạo chiều sâu)
  ctx.drawImage(
    cachedSprites.foliageBackCanvas,
    -cachedSprites.originX + canopySwayX * 0.7,
    -cachedSprites.originY + canopySwayY * 0.7,
    cachedSprites.width,
    cachedSprites.height,
  );

  // Thân cây & hệ thống cành 4 cấp
  ctx.drawImage(
    cachedSprites.trunkCanvas,
    -cachedSprites.originX,
    -cachedSprites.originY,
    cachedSprites.width,
    cachedSprites.height,
  );

  // Tầng lá trước (đan xen che một phần cành & đón nắng)
  ctx.drawImage(
    cachedSprites.foliageFrontCanvas,
    -cachedSprites.originX + canopySwayX,
    -cachedSprites.originY + canopySwayY,
    cachedSprites.width,
    cachedSprites.height,
  );

  if (isRainMode && onRainDrip && Math.random() < (isStormMode ? 0.14 : 0.05)) {
    const anchor =
      cachedSprites.dripAnchors[Math.floor(Math.random() * cachedSprites.dripAnchors.length)];
    if (anchor) {
      onRainDrip(
        treeBaseX + (anchor.x + canopySwayX) * treeScale,
        groundBaseY + (anchor.y + canopySwayY + 18) * treeScale,
      );
    }
  }

  ctx.restore();
}
