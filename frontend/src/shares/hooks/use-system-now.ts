"use client";

import { useEffect, useState } from "react";
import { getSyncedNow, subscribeServerTime } from "@/shares/lib/server-time";

/**
 * Theo dõi giờ server để cập nhật phần đếm tương đối, không đọc đồng hồ thiết bị.
 *
 * @param intervalMs - Chu kỳ cập nhật tính bằng ms, mặc định 60000.
 * @returns Date hiện tại theo mốc server và đồng hồ đơn điệu.
 */
export function useSystemNow(intervalMs = 60_000): Date {
  const [now, setNow] = useState(getSyncedNow);
  useEffect(() => {
    /** Đọc lại mốc server sau đồng bộ hoặc khi đến chu kỳ cập nhật. */
    const update = () => setNow(getSyncedNow());
    const unsubscribe = subscribeServerTime(update);
    const timer = setInterval(update, intervalMs);
    return () => {
      clearInterval(timer);
      unsubscribe();
    };
  }, [intervalMs]);
  return now;
}
