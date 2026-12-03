"use client";

import { useEffect, useState } from "react";
import {
  ensureServerTimeSynced,
  initializeServerTime,
  SERVER_TIME_SYNC_INTERVAL_MS,
} from "@/shares/lib/server-time";

/**
 * Khởi tạo giờ từ server render và làm mới qua endpoint thời gian khi mount.
 *
 * @param serverNowMs - Epoch ms do server cấp, không lấy từ đồng hồ trình duyệt.
 */
export function useServerTimeSync(serverNowMs: number): void {
  useState(() => initializeServerTime(serverNowMs));
  useEffect(() => {
    /** Làm mới mốc chuẩn; offline vẫn giữ mốc server đã biết. */
    const refresh = () => {
      void ensureServerTimeSynced().catch(() => undefined);
    };
    refresh();
    const timer = setInterval(refresh, SERVER_TIME_SYNC_INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);
}
