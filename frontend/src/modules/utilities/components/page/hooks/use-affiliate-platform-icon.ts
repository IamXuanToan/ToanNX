"use client";

import { useState } from "react";

/**
 * Nếu ảnh riêng bị lỗi thì dùng logo sàn local; ghi nhớ ảnh lỗi để không thử lại vô hạn.
 *
 * @param iconUrl - URL icon ưu tiên; để trống thì thử logo dự phòng.
 * @param fallbackIconUrl - Logo dự phòng khi icon riêng không có hoặc tải thất bại.
 * @returns URL ảnh hiện tại và handler chuyển sang logo dự phòng khi ảnh lỗi.
 */
export function useAffiliatePlatformIcon(iconUrl?: string | null, fallbackIconUrl?: string) {
  const [failed, setFailed] = useState<string[]>([]);
  const icon = [iconUrl, fallbackIconUrl].find((source) => source && !failed.includes(source));
  /**
   * Chuyển từ icon riêng sang logo dự phòng, sau đó ẩn ảnh nếu vẫn lỗi.
   */
  const onIconError = () => {
    if (icon) setFailed((sources) => (sources.includes(icon) ? sources : [...sources, icon]));
  };
  return { icon, onIconError };
}
