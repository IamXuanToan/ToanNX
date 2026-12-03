import { apiClient } from "@/shares/lib/api/api-client";

import { SYSTEM_API_ENDPOINTS } from "../constants/api-endpoints";
import type { AttachmentFolder } from "../types/attachment-folder.types";

/** Service khớp AttachmentFolderService; thư mục chỉ là metadata DB. */
export const attachmentFolderService = {
  /**
   * Thực hiện thao tác `listAll` trên API thư mục file, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param scope - Phạm vi người tạo.
   * @param signal - Tín hiệu hủy.
   * @returns Toàn bộ thư mục, không cắt ở
   * trang đầu.
   */
  async listAll(scope?: readonly string[], signal?: AbortSignal): Promise<AttachmentFolder[]> {
    // Không truyền `page` → BE trả toàn bộ thư mục trong phạm vi.
    return (
      await apiClient.get<AttachmentFolder[]>(SYSTEM_API_ENDPOINTS.attachmentFolders, {
        query: { ordering: "-created_at", scope },
        signal,
      })
    ).data;
  },
  /**
   * Tạo bản ghi mới qua API nghiệp vụ.
   *
   * @param data - Tên và cha của thư mục.
   * @param data.name - Tên trường hoặc phần tử dữ liệu cần đối chiếu.
   * @param data.parentId - Khóa chính phần tử cha; null để đặt phần tử ở cấp gốc.
   * @returns Nhóm của người đang đăng nhập.
   */
  async create(data: { name: string; parentId: string | null }): Promise<AttachmentFolder> {
    return (await apiClient.post<AttachmentFolder>(SYSTEM_API_ENDPOINTS.attachmentFolders, data))
      .data;
  },
  /**
   * Cập nhật dữ liệu bản ghi theo định danh.
   *
   * @param id - Thư mục cần sửa.
   * @param data - Tên và cha mới.
   * @param data.name - Tên trường hoặc phần tử dữ liệu cần đối chiếu.
   * @param data.parentId - Khóa chính phần tử cha; null để đặt phần tử ở cấp gốc.
   * @returns Nhóm đã cập nhật.
   */
  async update(
    id: string,
    data: { name: string; parentId: string | null },
  ): Promise<AttachmentFolder> {
    return (
      await apiClient.patch<AttachmentFolder>(SYSTEM_API_ENDPOINTS.attachmentFolder(id), data)
    ).data;
  },
  /**
   * Xóa bản ghi theo định danh qua API nghiệp vụ.
   *
   * @param options - Nhánh cần xóa mềm và lựa chọn giữ hay xóa mềm file bên trong.
   * @param options.id - Khóa chính bản ghi cần thao tác.
   * @param options.deleteFiles - Cờ xóa cả file trong nhánh khi xóa thư mục thay vì chuyển file về chưa phân loại.
   */
  async delete({ id, deleteFiles }: { id: string; deleteFiles: boolean }): Promise<void> {
    await apiClient.post(SYSTEM_API_ENDPOINTS.attachmentFolderDelete(id), { deleteFiles });
  },
};
