import { apiClient } from "@/shares/lib/api/api-client";
import { createCrudService } from "@/shares/lib/api/create-crud-service";

import { UTILITIES_API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  Page,
  PageDetail,
  PageFilters,
  PageInput,
  PageMetadataResult,
  PageStatus,
  PublicPage,
} from "../types/page.types";

/** `content`, `contentConfig` là JSON tùy biến: giữ nguyên khóa của cấu hình. */
const OPAQUE = ["content", "contentConfig", "styleConfig", "responsiveConfig"] as const;

const crud = createCrudService<Page, PageFilters, PageInput, Partial<PageInput>, PageDetail>(
  UTILITIES_API_ENDPOINTS.pages,
  { opaqueKeys: OPAQUE },
);

/** Dịch vụ API quản lý trang tùy chỉnh, tương ứng `utilities/services/page_service.py` ở backend. */
export const pageService = {
  ...crud,

  /**
   * Đổi trạng thái một nhóm trang.
   *
   * @param ids - ID trang trong phạm vi quyền.
   * @param status - Trạng thái mới.
   * @returns Số bản ghi đã đổi.
   */
  bulkSetStatus(ids: string[], status: PageStatus): Promise<number> {
    return crud.bulkUpdate(ids, { status });
  },

  /**
   * Sao chép trang trong phạm vi quyền.
   *
   * @param id - Trang gốc.
   * @returns Bản sao nháp của người thực hiện.
   */
  async duplicate(id: string): Promise<PageDetail> {
    return (
      await apiClient.post<PageDetail>(UTILITIES_API_ENDPOINTS.pageDuplicate(id), undefined, {
        opaqueKeys: OPAQUE,
      })
    ).data;
  },

  /**
   * Lấy thông tin metadata sản phẩm/liên kết từ URL.
   *
   * @param url - Đường dẫn sản phẩm.
   * @param platforms - Danh mục nền tảng của bản nháp để nhận diện; bỏ trống dùng nhận diện mặc định.
   * @returns Thông tin metadata đã trích xuất.
   */
  async fetchMetadata(
    url: string,
    platforms?: Array<{ code: string; name?: string; urlPattern?: string }>,
  ): Promise<PageMetadataResult> {
    const res = await apiClient.post<PageMetadataResult>(
      UTILITIES_API_ENDPOINTS.pageFetchMetadata,
      { url, ...(platforms ? { platforms } : {}) },
    );
    return res.data;
  },

  /**
   * Lấy dữ liệu công khai của trang qua segment và slug.
   *
   * @param segment - Segment của đường dẫn (ví dụ "p").
   * @param slug - Slug của trang.
   * @param signal - Tín hiệu hủy.
   * @returns Dữ liệu trang công khai.
   */
  async getPublic(segment: string, slug: string, signal?: AbortSignal): Promise<PublicPage> {
    const res = await apiClient.get<PublicPage>(UTILITIES_API_ENDPOINTS.pagePublic(segment, slug), {
      opaqueKeys: OPAQUE,
      signal,
    });
    return res.data;
  },
};
