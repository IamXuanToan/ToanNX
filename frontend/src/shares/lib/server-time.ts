const SERVER_TIME_STORAGE_KEY = "server_time_sync";
const SERVER_TIME_TTL_MS = 30 * 60 * 1000;

/** Cấu trúc lưu độ lệch giờ server và thời điểm đồng bộ trong `sessionStorage`. */
interface StoredTimeSync {
  offsetMs: number;
  syncedAt: number;
}

let cachedOffsetMs: number | null = null;
let lastSyncedAt = 0;
let pendingSync: Promise<number> | null = null;
const listeners = new Set<() => void>();

/**
 * Đọc độ lệch giờ server đã lưu trong `sessionStorage` nếu còn hạn TTL.
 *
 * @returns Độ lệch ms (`serverMs - clientMs`) hoặc `null` nếu chưa có/hết hạn.
 */
function readStoredOffset(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SERVER_TIME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredTimeSync>;
    if (
      typeof parsed.offsetMs === "number" &&
      Number.isFinite(parsed.offsetMs) &&
      typeof parsed.syncedAt === "number" &&
      Date.now() - parsed.syncedAt < SERVER_TIME_TTL_MS
    ) {
      lastSyncedAt = parsed.syncedAt;
      return parsed.offsetMs;
    }
  } catch {
    // bỏ qua lỗi sessionStorage
  }
  return null;
}

/**
 * Lấy độ lệch hiện tại giữa giờ server và đồng hồ trình duyệt.
 *
 * @returns Độ lệch ms (`0` nếu chưa đồng bộ).
 */
export function getServerTimeOffsetMs(): number {
  if (cachedOffsetMs !== null) return cachedOffsetMs;
  const stored = readStoredOffset();
  if (stored !== null) {
    cachedOffsetMs = stored;
    return stored;
  }
  return 0;
}

/**
 * Trả về đối tượng `Date` hiện tại đã hiệu chỉnh theo giờ server (không phụ thuộc đồng hồ máy người dùng).
 *
 * @returns Thời điểm hiện tại theo giờ server.
 */
export function getSyncedNow(): Date {
  return new Date(Date.now() + getServerTimeOffsetMs());
}

/**
 * Đăng ký nhận thông báo khi độ lệch giờ server vừa được đồng bộ lại.
 *
 * @param listener - Hàm callback gọi lại sau khi đồng bộ.
 * @returns Hàm hủy đăng ký.
 */
export function subscribeServerTime(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Đồng bộ độ lệch giờ từ endpoint `/api/time` của server (tối đa 1 lần mỗi 30 phút, gộp request song song).
 *
 * @returns Độ lệch ms giữa server và trình duyệt.
 */
export function ensureServerTimeSynced(): Promise<number> {
  if (typeof window === "undefined") return Promise.resolve(0);

  const nowClient = Date.now();
  if (cachedOffsetMs !== null && nowClient - lastSyncedAt < SERVER_TIME_TTL_MS) {
    return Promise.resolve(cachedOffsetMs);
  }

  const stored = readStoredOffset();
  if (stored !== null) {
    cachedOffsetMs = stored;
    return Promise.resolve(stored);
  }

  if (pendingSync) return pendingSync;

  pendingSync = (async () => {
    try {
      const t0 = Date.now();
      const res = await fetch("/api/time", {
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      const t1 = Date.now();
      if (!res.ok) return getServerTimeOffsetMs();

      const data = (await res.json()) as { nowMs?: number };
      if (typeof data.nowMs === "number" && Number.isFinite(data.nowMs)) {
        const midpoint = (t0 + t1) / 2;
        const offset = Math.round(data.nowMs - midpoint);
        cachedOffsetMs = offset;
        lastSyncedAt = t1;
        try {
          window.sessionStorage.setItem(
            SERVER_TIME_STORAGE_KEY,
            JSON.stringify({ offsetMs: offset, syncedAt: t1 }),
          );
        } catch {
          // bỏ qua lỗi sessionStorage
        }
        listeners.forEach((fn) => fn());
        return offset;
      }
    } catch {
      // Dự phòng an toàn khi offline hoặc timeout
    } finally {
      pendingSync = null;
    }
    return getServerTimeOffsetMs();
  })();

  return pendingSync;
}
