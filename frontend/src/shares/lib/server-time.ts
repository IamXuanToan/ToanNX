let serverEpochMs: number | null = null;
let monotonicAnchor = 0;
let lastSync = Number.NEGATIVE_INFINITY;
let pendingSync: Promise<number> | null = null;
/** Chu kỳ làm mới mốc giờ server và thời hạn cache, tính bằng ms. */
export const SERVER_TIME_SYNC_INTERVAL_MS = 30 * 60 * 1000;
const listeners = new Set<() => void>();

/**
 * Ghi mốc server và neo vào đồng hồ đơn điệu; không đọc đồng hồ lịch của thiết bị.
 *
 * @param nowMs - Epoch ms do server cấp hoặc fixture server trong test.
 * @throws {RangeError} Khi mốc thời gian không hữu hạn.
 */
export function initializeServerTime(nowMs: number): void {
  if (!Number.isFinite(nowMs) || !Number.isFinite(new Date(nowMs).getTime()))
    throw new RangeError("Mốc giờ server không hợp lệ.");
  serverEpochMs = nowMs;
  monotonicAnchor = performance.now();
  lastSync = Number.NEGATIVE_INFINITY;
}

/**
 * Lấy thời điểm tuyệt đối từ server và khoảng đã trôi qua trên đồng hồ đơn điệu.
 *
 * @returns Date theo giờ server, độc lập đồng hồ lịch và múi giờ của thiết bị.
 * @throws {Error} Khi client chưa nhận mốc server từ AppProviders hoặc endpoint đồng bộ.
 */
export function getSyncedNow(): Date {
  // Nhánh này chỉ chạy trên server; client bắt buộc có mốc được server cấp.
  if (typeof window === "undefined" && serverEpochMs === null) return new Date(Date.now());
  if (serverEpochMs === null) throw new Error("Chưa đồng bộ giờ server.");
  return new Date(serverEpochMs + performance.now() - monotonicAnchor);
}

/**
 * Đăng ký nhận thông báo khi giờ server được làm mới.
 *
 * @param listener - Callback đọc lại thời gian sau đồng bộ.
 * @returns Hàm gỡ chính callback đã đăng ký.
 */
export function subscribeServerTime(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Làm mới giờ từ /api/time, gộp request song song và giữ mốc server cũ khi offline.
 *
 * @returns Epoch ms hiện tại theo mốc server; không trả giờ thiết bị khi request lỗi.
 * @throws {Error} Khi chưa có mốc server và không lấy được dữ liệu hợp lệ.
 */
export function ensureServerTimeSynced(): Promise<number> {
  if (typeof window === "undefined") return Promise.resolve(getSyncedNow().getTime());
  if (performance.now() - lastSync < SERVER_TIME_SYNC_INTERVAL_MS)
    return Promise.resolve(getSyncedNow().getTime());
  if (pendingSync) return pendingSync;
  pendingSync = (async () => {
    try {
      const started = performance.now();
      const response = await fetch("/api/time", {
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) throw new Error("Không đọc được giờ server.");
      const data = (await response.json()) as { nowMs?: number };
      if (typeof data.nowMs !== "number" || !Number.isFinite(data.nowMs))
        throw new Error("Giờ server không hợp lệ.");
      initializeServerTime(data.nowMs + (performance.now() - started) / 2);
      lastSync = performance.now();
      listeners.forEach((listener) => listener());
    } catch (error) {
      if (serverEpochMs === null) throw error;
    } finally {
      pendingSync = null;
    }
    return getSyncedNow().getTime();
  })();
  return pendingSync;
}
