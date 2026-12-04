"use client";

import { useState } from "react";

/**
 * Điều phối dữ liệu và các tương tác của giao diện file đính kèm.
 *
 * @returns Trạng thái lỗi ảnh; component được đặt key theo id để đổi file không giữ lỗi cũ.
 */
export function useAttachmentPreview() {
  const [failed, setFailed] = useState(false);
  return {
    failed,
    /**
     * Chuyển lỗi thao tác thành trạng thái hoặc thông báo giao diện.
     */
    onError: () => setFailed(true),
  };
}
