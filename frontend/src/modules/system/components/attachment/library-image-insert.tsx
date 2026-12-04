"use client";

import { AttachmentPicker } from "./attachment-picker";
import { useLibraryImageInsert } from "./hooks/use-library-image-insert";

/**
 * Mục "Ảnh từ Thư viện" trong menu Chèn; lưu `attachmentId` để BE dựng URL theo file hiện tại.
 *
 * @param props - Dữ liệu và callback của component, gồm `canUpload`.
 * @param props.canUpload - Cờ quyền `canUpload` đã được caller phân giải để bật hoặc khóa thao tác tương ứng.
 * @returns Cây React hiển thị file đính kèm theo dữ liệu và trạng thái hiện tại.
 */
export function LibraryImageInsert({ canUpload }: { canUpload: boolean }) {
  const { isOpen, close, handleSelect } = useLibraryImageInsert();

  if (!isOpen) return null;
  return <AttachmentPicker canUpload={canUpload} onClose={close} onSelect={handleSelect} />;
}
