"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

/** Chuẩn hóa link tab cũ, giữ nguyên bộ lọc và trạng thái Hồ sơ đang mở. */
export function useSettingPanel() {
  const searchParams = useSearchParams();
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has("tab")) return;
    params.delete("tab");
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  }, [searchParams]);
}
