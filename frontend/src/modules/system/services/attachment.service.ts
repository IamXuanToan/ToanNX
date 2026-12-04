import { env } from "@/shares/config/env";
import { apiClient } from "@/shares/lib/api/api-client";
import { createCrudService } from "@/shares/lib/api/create-crud-service";

import { SYSTEM_API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  Attachment,
  AttachmentAccess,
  AttachmentFilters,
  AttachmentUploadInput,
  AttachmentVisibility,
  UpdateAttachmentInput,
} from "../types/attachment.types";

const crud = createCrudService<
  Attachment,
  AttachmentFilters,
  AttachmentUploadInput,
  UpdateAttachmentInput
>(SYSTEM_API_ENDPOINTS.attachments);

/** Service tương ứng `AttachmentService` của backend: CRUD chuẩn + upload multipart + chuyển thư mục. */
export const attachmentService = {
  list: crud.list,
  get: crud.get,
  update: crud.update,
  delete: crud.delete,
  history: crud.history,
  /**
   * Xóa mềm nhiều file trong cùng transaction.
   *
   * @returns Số file đã xóa.
   */
  bulkDelete: crud.bulkDelete,

  /**
   * Kiểm quyền qua endpoint nội dung mà không theo URL ký hoặc đọc body nội dung tệp.
   *
   * @param id - ID tệp cần mở.
   * @param signal - Tín hiệu hủy chờ kết quả của React Query.
   * @returns Trạng thái mở/chưa đăng nhập/không được phép và URL API để trình duyệt mở sau đó.
   * @throws ApiError Khi mạng, timeout hoặc máy chủ lỗi; các lỗi này không phải thiếu quyền.
   */
  async checkAccess(id: string, signal?: AbortSignal): Promise<AttachmentAccess> {
    const path = SYSTEM_API_ENDPOINTS.attachmentContent(id);
    const response = await apiClient.getResponse(
      path,
      { signal, redirect: "manual", query: { checkAccess: true } },
      [401, 403, 404],
    );
    return {
      status:
        response.type === "opaqueredirect" || response.ok
          ? "opening"
          : response.status === 401
            ? "unauthenticated"
            : "forbidden",
      contentUrl: `${env.apiBaseUrl}${path}`,
    };
  },

  /**
   * URL đọc nội dung file (`…/content?stream=1`, gọi trực tiếp Django backend). Dùng khi cần bytes
   * bằng `fetch`/canvas (trình sửa ảnh): URL storage R2 khác origin, không có CORS thì trình duyệt chặn.
   *
   * @param id - Id file.
   * @returns Đường dẫn đầy đủ `https://api.toannx.com/api/v1/system/attachments/{id}/content?stream=1`.
   */
  contentStreamUrl(id: string): string {
    return `${env.apiBaseUrl}${SYSTEM_API_ENDPOINTS.attachmentContent(id)}?stream=1`;
  },
  /**
   * Tải tệp multipart vào thư viện với deadline dành riêng cho upload.
   *
   * @param input - File, nhóm logic và chế độ xem (không gửi thì backend tự chọn).
   * @param input.file - File người dùng chọn hoặc bản ghi file đang được xử lý.
   * @param input.folderId - Khóa chính thư mục liên quan.
   * @param input.visibility - Không gửi: backend tự chọn (CSV/XLSX/XML riêng tư, loại khác công khai).
   * @returns File đã kiểm tra và lưu.
   */
  async upload({ file, folderId, visibility }: AttachmentUploadInput): Promise<Attachment> {
    const body = new FormData();
    body.append("file", file);
    // FormData đi nguyên trạng, không qua bộ chuyển camelCase của apiClient.
    if (folderId) body.append("folder_id", folderId);
    if (visibility) body.append("visibility", visibility);
    return (
      await apiClient.post<Attachment>(SYSTEM_API_ENDPOINTS.attachments, body, {
        timeoutMs: env.uploadTimeoutMs,
      })
    ).data;
  },
  /**
   * Chuyển đồng thời các tệp được chọn sang thư mục khác.
   *
   * @param ids - File trong phạm vi quyền.
   * @param folderId - Nhóm đích hoặc null để bỏ phân loại.
   * @returns Số file chuyển nhóm; URL giữ nguyên.
   */
  move(ids: string[], folderId: string | null): Promise<number> {
    return crud.bulkUpdate(ids, { folderId });
  },
  /**
   * Đổi chế độ xem qua endpoint chuyển kho có kiểm quyền của backend.
   *
   * @param id - File trong phạm vi quyền.
   * @param visibility - Chế độ mới.
   * @returns File sau khi chuyển kho, giữ nguyên ID.
   */
  async setVisibility(id: string, visibility: AttachmentVisibility): Promise<Attachment> {
    return (
      await apiClient.post<Attachment>(SYSTEM_API_ENDPOINTS.attachmentVisibility(id), {
        visibility,
      })
    ).data;
  },
};

/**
 * Định dạng dung lượng tệp gọn theo đơn vị B, KB hoặc MB.
 *
 * @param size - Dung lượng byte không âm do backend trả về.
 * @returns Dung lượng gọn, không làm tròn file nhỏ thành 0 KB.
 */
export function formatAttachmentSize(size: number): string {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${Number((size / (1024 * 1024)).toFixed(1))} MB`;
}
