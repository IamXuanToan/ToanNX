/** Bảng màu dự phòng cho biểu đồ khi nền tảng chưa cấu hình mã màu HEX. */
export const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
  "var(--chart-7)",
  "var(--chart-8)",
] as const;

/** Các màu gợi ý chuẩn tương phản cho Nền tảng Tài chính. */
export const PLATFORM_COLOR_PRESETS = [
  "#2563EB",
  "#DC2626",
  "#0891B2",
  "#EA580C",
  "#DB2777",
  "#7C3AED",
  "#16A34A",
  "#D97706",
] as const;

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const LIGHT_CARD_LUMINANCE = 1.0;
const DARK_CARD_LUMINANCE = 0.008;
const MIN_LIGHT_CONTRAST = 3.5;
const MIN_DARK_CONTRAST = 4.8;

/**
 * Chọn màu biểu đồ theo chỉ số chuỗi dữ liệu.
 *
 * @param index - Thứ tự (xoay vòng 8 màu).
 * @returns Giá trị CSS cho Recharts/ChartConfig.
 */
export function chartColor(index: number): string {
  return CHART_COLORS[index % CHART_COLORS.length];
}

/**
 * Kiểm màu có đúng định dạng HEX được biểu đồ hỗ trợ.
 *
 * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @returns `true` nếu value là chuỗi màu HEX được HEX_COLOR_RE chấp nhận sau khi trim; ngược lại `false`.
 */
export function isValidHexColor(value: string | null | undefined): value is string {
  return typeof value === "string" && HEX_COLOR_RE.test(value.trim());
}

/**
 * Chuyển một kênh sRGB sang giá trị tuyến tính để tính độ sáng.
 *
 * @param channel - Giá trị một kênh màu hoặc kênh xử lý đang xét.
 * @returns Giá trị kênh màu đã tuyến tính hóa từ sRGB.
 */
function srgbToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/**
 * Tách các kênh đỏ, xanh lá và xanh dương từ mã màu HEX.
 *
 * @param hex - Mã màu HEX cần chuyển đổi.
 * @returns Tuple [đỏ, xanh lá, xanh dương] đã đọc từ mã HEX.
 */
function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.trim().slice(1);
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

/**
 * Ghép các kênh RGB thành mã màu HEX.
 *
 * @param r - Giá trị kênh màu đỏ.
 * @param g - Giá trị kênh màu xanh lá.
 * @param b - Giá trị kênh màu xanh dương hoặc giá trị đối chiếu thứ hai theo phép tính.
 * @returns Chuỗi màu HEX gồm ba kênh RGB đã chuẩn hóa.
 */
function rgbToHex(r: number, g: number, b: number): string {
  /**
   * Kẹp giá trị số trong cận nhỏ nhất và lớn nhất.
   *
   * @param v - Giá trị số cần kẹp trong khoảng hợp lệ.
   * @returns Giá trị số đã được kẹp giữa cận nhỏ nhất và lớn nhất.
   */
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;
}

/**
 * Tính độ sáng tương đối từ mã màu HEX.
 *
 * @param hex - Mã màu HEX cần chuyển đổi.
 * @returns Độ sáng tương đối của màu theo các kênh sRGB đã tuyến tính hóa.
 */
export function hexLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

/**
 * Tính tỷ lệ tương phản của hai màu theo độ sáng tương đối.
 *
 * @param lumA - Độ sáng tương đối của màu thứ nhất.
 * @param lumB - Độ sáng tương đối của màu thứ hai.
 * @returns Tỷ lệ tương phản giữa màu sáng hơn và màu tối hơn.
 */
export function contrastRatio(lumA: number, lumB: number): number {
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Chuyển bộ ba màu RGB sang HSL.
 *
 * @param r - Giá trị kênh màu đỏ.
 * @param g - Giá trị kênh màu xanh lá.
 * @param b - Giá trị kênh màu xanh dương hoặc giá trị đối chiếu thứ hai theo phép tính.
 * @returns Tuple [sắc độ, độ bão hòa, độ sáng] theo thang của helper chuyển màu.
 */
function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h / 6, s, l];
}

/**
 * Chuyển bộ ba màu HSL sang RGB.
 *
 * @param h - Thành phần sắc độ H của màu HSL.
 * @param s - Thành phần độ bão hòa S của màu HSL.
 * @param l - Thành phần độ sáng L của màu HSL.
 * @returns Tuple [đỏ, xanh lá, xanh dương] sau khi chuyển từ HSL.
 */
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = l * 255;
    return [v, v, v];
  }
  /**
   * Tính giá trị một kênh RGB từ các thành phần HSL.
   *
   * @param p - Thành phần trung gian p của phép chuyển HSL sang RGB.
   * @param q - Thành phần trung gian q của phép chuyển HSL sang RGB.
   * @param t - Hàm dịch trong namespace hiện tại.
   * @returns Giá trị một kênh RGB suy ra từ p, q và sắc độ đang xét.
   */
  const hue2rgb = (p: number, q: number, t: number) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [hue2rgb(p, q, h + 1 / 3) * 255, hue2rgb(p, q, h) * 255, hue2rgb(p, q, h - 1 / 3) * 255];
}

/**
 * Điều chỉnh độ sáng màu để đạt mức tương phản được yêu cầu.
 *
 * @param hex - Mã màu HEX cần chuyển đổi.
 * @param backgroundLum - Độ sáng tương đối của màu nền.
 * @param minContrast - Tỷ lệ tương phản nhỏ nhất cần đạt.
 * @param direction - Hướng di chuyển hoặc hướng căn chỉnh.
 * @returns Mã HEX đã điều chỉnh độ sáng để đáp ứng ngưỡng tương phản khi có thể.
 */
function tuneLightnessForContrast(
  hex: string,
  backgroundLum: number,
  minContrast: number,
  direction: "darker" | "lighter",
): string {
  const currentLum = hexLuminance(hex);
  if (contrastRatio(currentLum, backgroundLum) >= minContrast) {
    return hex.trim().toUpperCase();
  }
  const [r, g, b] = parseHexRgb(hex);
  const [h, s, baseL] = rgbToHsl(r, g, b);
  let lo = direction === "darker" ? 0.08 : baseL;
  let hi = direction === "darker" ? baseL : 0.86;
  let best = hex.trim().toUpperCase();
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    const candidateHex = rgbToHex(...hslToRgb(h, s, mid));
    const ratio = contrastRatio(hexLuminance(candidateHex), backgroundLum);
    if (ratio >= minContrast) {
      best = candidateHex;
      if (direction === "darker") lo = mid;
      else hi = mid;
    } else if (direction === "darker") {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return best;
}

/**
 * Chuyển đổi mã màu HEX người dùng cấu hình thành cặp màu `{ light, dark }` giữ đúng sắc độ
 * nhưng bảo đảm độ tương phản rõ nét trên nền Card Sáng và Card Tối của hệ thống.
 *
 * @param hexColor - Mã màu `#RRGGBB`.
 * @returns Cặp màu cho `ChartContainer` theo từng theme.
 */
export function resolveLightDarkChartColor(hexColor: string): { light: string; dark: string } {
  const normalized = hexColor.trim().toUpperCase();
  return {
    light: tuneLightnessForContrast(normalized, LIGHT_CARD_LUMINANCE, MIN_LIGHT_CONTRAST, "darker"),
    dark: tuneLightnessForContrast(normalized, DARK_CARD_LUMINANCE, MIN_DARK_CONTRAST, "lighter"),
  };
}

/**
 * Trả về cấu hình màu `ChartConfig` cho một nền tảng (dùng màu cấu hình nếu hợp lệ, ngược lại xoay vòng palette).
 *
 * @param label - Tên hiển thị trên chú giải/tooltip.
 * @param color - Mã màu HEX từ backend (có thể rỗng).
 * @param fallbackIndex - Chỉ số xoay vòng mặc định.
 * @returns Cấu hình nhãn và màu hợp lệ của nền tảng cho ChartConfig, dùng màu dự phòng khi cần.
 */
export function platformChartConfigItem(
  label: string,
  color: string | null | undefined,
  fallbackIndex: number,
) {
  if (isValidHexColor(color)) {
    return { label, theme: resolveLightDarkChartColor(color) };
  }
  return { label, color: chartColor(fallbackIndex) };
}
