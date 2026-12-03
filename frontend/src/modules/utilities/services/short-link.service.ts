import { apiClient } from "@/shares/lib/api/api-client";
import { createCrudService } from "@/shares/lib/api/create-crud-service";

import { UTILITIES_API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  PublicShortLink,
  ShortLink,
  ShortLinkDetail,
  ShortLinkFilters,
  ShortLinkInput,
  ShortLinkStatus,
  ShortLinkStats,
} from "../types/short-link.types";

const crud = createCrudService<
  ShortLink,
  ShortLinkFilters,
  ShortLinkInput,
  Partial<ShortLinkInput>,
  ShortLinkDetail
>(UTILITIES_API_ENDPOINTS.shortLinks);

/** Service link rút gọn (BE `utilities/services/short_link_service.py`). */
export const shortLinkService = {
  ...crud,

  /**
   * Lấy tổng link/click và top link của chính tài khoản hiện tại.
   *
   * @param signal - Tín hiệu hủy chờ từ React Query.
   * @returns Thống kê không phân trang; server luôn cố định owner kể cả tài khoản Admin.
   */
  async stats(signal?: AbortSignal): Promise<ShortLinkStats> {
    return (await apiClient.get<ShortLinkStats>(UTILITIES_API_ENDPOINTS.shortLinkStats, { signal }))
      .data;
  },

  /**
   * Tạo link, bỏ slug rỗng để backend tự sinh.
   *
   * @param input - Dữ liệu form đã validate.
   * @returns Link mới.
   */
  create(input: ShortLinkInput): Promise<ShortLinkDetail> {
    const { slug, ...rest } = input;
    return crud.create(slug ? input : rest);
  },

  /**
   * Lấy thông tin công khai của link rút gọn qua slug.
   *
   * @param slug - Slug của link.
   * @param signal - Tín hiệu hủy.
   * @returns Thông tin công khai của link.
   */
  async resolve(slug: string, signal?: AbortSignal): Promise<PublicShortLink> {
    const response = await apiClient.get<PublicShortLink>(
      UTILITIES_API_ENDPOINTS.shortLinkResolve(slug),
      { signal },
    );
    return response.data;
  },

  /**
   * Mở khóa link công khai.
   *
   * @param slug - Slug công khai.
   * @param password - Mật khẩu người xem nhập.
   * @returns URL đích sau xác thực.
   */
  async unlock(slug: string, password: string): Promise<string> {
    const response = await apiClient.post<{ destinationUrl: string }>(
      UTILITIES_API_ENDPOINTS.shortLinkResolve(slug),
      { password },
    );
    return response.data.destinationUrl;
  },

  /**
   * Đổi trạng thái một nhóm link.
   *
   * @param ids - ID link trong phạm vi quyền.
   * @param status - Bật/tắt.
   * @returns Số bản ghi đã đổi.
   */
  bulkSetStatus(ids: string[], status: ShortLinkStatus): Promise<number> {
    return crud.bulkUpdate(ids, { status });
  },
};
