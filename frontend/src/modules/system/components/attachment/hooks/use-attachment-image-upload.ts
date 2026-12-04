"use client";

import { useState } from "react";

import type { UploadedFile } from "@/shares/components/common/image-upload.types";

import type { Attachment } from "../../../types/attachment.types";

/**
 * Điều phối dữ liệu và các tương tác của giao diện file đính kèm.
 *
 * @param onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @returns Trạng thái mở Thư viện và callback chọn ảnh có sẵn.
 */
export function useAttachmentImageUpload(onChange: (file: UploadedFile | null) => void) {
  const [libraryOpen, setLibraryOpen] = useState(false);
  return {
    libraryOpen,
    /**
     * Mở Thư viện file cho file đính kèm.
     */
    openLibrary: () => setLibraryOpen(true),
    /**
     * Đóng Thư viện file cho file đính kèm.
     */
    closeLibrary: () => setLibraryOpen(false),
    /**
     * Chọn phần tử hiện tại và chuyển tiếp giá trị tới caller.
     *
     * @param file - File người dùng chọn hoặc bản ghi file đang được xử lý.
     */
    select: (file: Attachment) => {
      onChange({
        id: file.id,
        url: file.url,
        name: file.originalName,
        alt: file.altText || file.originalName,
        size: file.size,
        contentType: file.contentType,
      });
      setLibraryOpen(false);
    },
  };
}
