import { apiClient } from "@/shares/lib/api/api-client";
import { createCrudService } from "@/shares/lib/api/create-crud-service";
import { DEFAULT_PAGE_SIZE } from "@/shares/constants/pagination";

import { UTILITIES_API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  DonationListParams,
  DonationPublicFeedItem,
  DonationPublicLeaderboardItem,
  DonationStats,
  DonationTransaction,
} from "../types/donation.types";

const crud = createCrudService<DonationTransaction, DonationListParams>(
  UTILITIES_API_ENDPOINTS.donations,
);

/** Service quyên góp (BE `utilities/services/donation_transaction_service.py`). */
export const donationService = {
  ...crud,

  /**
   * Đổi trạng thái ẩn/hiện bình luận giao dịch ủng hộ.
   *
   * @param id - ID giao dịch trong phạm vi quyền của người gọi.
   * @param isHidden - Có ẩn bình luận trên feed công khai hay không.
   * @param signal - Tín hiệu hủy chờ tùy chọn.
   * @returns Giao dịch sau cập nhật.
   */
  async toggleHidden(
    id: string,
    isHidden: boolean,
    signal?: AbortSignal,
  ): Promise<DonationTransaction> {
    return (
      await apiClient.post<DonationTransaction>(
        UTILITIES_API_ENDPOINTS.donationToggleHidden(id),
        { is_hidden: isHidden },
        { signal },
      )
    ).data;
  },

  /**
   * Đọc thống kê ủng hộ theo trang, khoảng ngày và owner.
   *
   * @param params - Bộ lọc được backend kiểm quyền; Portal truyền owner hiện tại.
   * @param signal - Tín hiệu hủy chờ từ React Query.
   * @returns Tổng tiền, nhóm quà tặng và chuỗi số liệu theo ngày.
   */
  async stats(
    params?: {
      page_id?: string;
      page?: string;
      date_from?: string;
      date_to?: string;
      owner?: string;
      owner_id?: string;
    },
    signal?: AbortSignal,
  ): Promise<DonationStats> {
    return (
      await apiClient.get<DonationStats>(UTILITIES_API_ENDPOINTS.donationStats, {
        query: params,
        signal,
      })
    ).data;
  },

  /**
   * Đọc feed ủng hộ công khai theo trang, giữ quy tắc ẩn tiền/bình luận của server.
   *
   * @param pageId - ID trang ủng hộ công khai.
   * @param limit - Số mục tối đa của trang, mặc định 20.
   * @param page - Số trang từ 1, mặc định 1.
   * @param signal - Tín hiệu hủy chờ từ React Query.
   * @returns Các lượt ủng hộ được phép hiển thị công khai.
   */
  async getPublicFeed(
    pageId: string,
    limit: number = DEFAULT_PAGE_SIZE,
    page: number = 1,
    signal?: AbortSignal,
  ): Promise<DonationPublicFeedItem[]> {
    return (
      await apiClient.get<DonationPublicFeedItem[]>(
        UTILITIES_API_ENDPOINTS.donationPublicFeed(pageId),
        {
          query: { limit, page },
          signal,
        },
      )
    ).data;
  },

  /**
   * Đọc bảng vinh danh ủng hộ công khai của trang.
   *
   * @param pageId - ID trang ủng hộ công khai.
   * @param signal - Tín hiệu hủy chờ từ React Query.
   * @returns Nhóm người ủng hộ do server cho phép công khai.
   */
  async getPublicLeaderboard(
    pageId: string,
    signal?: AbortSignal,
  ): Promise<DonationPublicLeaderboardItem[]> {
    return (
      await apiClient.get<DonationPublicLeaderboardItem[]>(
        UTILITIES_API_ENDPOINTS.donationPublicLeaderboard(pageId),
        { signal },
      )
    ).data;
  },
};
