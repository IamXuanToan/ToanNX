import type { AttachmentFolder } from "../types/attachment-folder.types";

/**
 * Ghép đường dẫn tên theo cha, dừng ở cha thiếu hoặc chu trình dữ liệu.
 *
 * @param folder - Thư mục cần hiển thị.
 * @param folders - Cây đã giới hạn quyền.
 * @returns Đường dẫn logic từ gốc tới thư mục.
 */
export function folderPath(folder: AttachmentFolder, folders: readonly AttachmentFolder[]): string {
  const names = [folder.name];
  const visited = new Set([folder.id]);
  let parentId = folder.parentId;
  while (parentId && !visited.has(parentId)) {
    visited.add(parentId);
    const parent = folders.find((item) => item.id === parentId);
    if (!parent) break;
    names.unshift(parent.name);
    parentId = parent.parentId;
  }
  return names.join(" / ");
}

/**
 * Kiểm cha dự kiến không thuộc chính nhánh và không có chu trình sẵn.
 *
 * @param candidate - Cha dự kiến.
 * @param folderId - Nhánh đang sửa.
 * @param folders - Cây đầy đủ trong phạm vi truy cập.
 * @returns True khi có thể chọn cha mà không tạo chu trình.
 */
export function canParentFolder(
  candidate: AttachmentFolder,
  folderId: string,
  folders: readonly AttachmentFolder[],
): boolean {
  const visited = new Set<string>();
  let current: AttachmentFolder | undefined = candidate;
  while (current) {
    if (current.id === folderId || visited.has(current.id)) return false;
    visited.add(current.id);
    current = folders.find((item) => item.id === current?.parentId);
  }
  return true;
}
