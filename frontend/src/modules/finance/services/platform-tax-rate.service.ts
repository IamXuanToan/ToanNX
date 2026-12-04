import { apiClient } from "@/shares/lib/api/api-client";

import { FINANCE_API_ENDPOINTS } from "../constants/api-endpoints";
import type {
  PlatformTaxRate,
  PlatformTaxRateInput,
  PlatformTaxRateMutation,
} from "../types/platform-tax-rate.types";

/** Service lịch sử khấu trừ của nền tảng (BE `finance/services/platform_tax_rate_service.py`). */
export const platformTaxRateService = {
  /**
   * Lấy danh sách bản ghi theo bộ lọc hiện tại.
   *
   * @param platformId - Nền tảng.
   * @param signal - Hủy.
   * @returns Lịch sử mới nhất trước.
   */
  async list(platformId: string, signal?: AbortSignal): Promise<PlatformTaxRate[]> {
    return (
      await apiClient.get<PlatformTaxRate[]>(FINANCE_API_ENDPOINTS.platformTaxRates(platformId), {
        signal,
      })
    ).data;
  },

  /**
   * Thực hiện thao tác `resolve` trên API mốc khấu trừ của nền tảng, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param platformId - Nền tảng.
   * @param date - Ngày (YYYY-MM-DD).
   * @param signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
   * @returns Mốc áp dụng hoặc null.
   */
  async resolve(
    platformId: string,
    date: string,
    signal?: AbortSignal,
  ): Promise<PlatformTaxRate | null> {
    return (
      await apiClient.get<PlatformTaxRate | null>(
        FINANCE_API_ENDPOINTS.platformTaxRateResolve(platformId),
        {
          query: { date },
          signal,
        },
      )
    ).data;
  },

  /**
   * Tạo bản ghi mới qua API nghiệp vụ.
   *
   * @param platformId - Khóa chính nền tảng thu nhập liên quan.
   * @param input - Dữ liệu đầu vào của thao tác.
   * @returns Mốc mới + giao dịch bị ảnh hưởng.
   */
  async create(platformId: string, input: PlatformTaxRateInput): Promise<PlatformTaxRateMutation> {
    return (
      await apiClient.post<PlatformTaxRateMutation>(
        FINANCE_API_ENDPOINTS.platformTaxRates(platformId),
        input,
      )
    ).data;
  },

  /**
   * Cập nhật dữ liệu bản ghi theo định danh.
   *
   * @param platformId - Khóa chính nền tảng thu nhập liên quan.
   * @param rateId - Khóa chính `rateId` dùng để định vị bản ghi liên quan.
   * @param input - Dữ liệu đầu vào của thao tác.
   * @returns Mốc sau khi sửa + giao dịch bị ảnh hưởng.
   */
  async update(
    platformId: string,
    rateId: string,
    input: PlatformTaxRateInput,
  ): Promise<PlatformTaxRateMutation> {
    return (
      await apiClient.patch<PlatformTaxRateMutation>(
        FINANCE_API_ENDPOINTS.platformTaxRate(platformId, rateId),
        input,
      )
    ).data;
  },

  /**
   * Xóa mốc khấu trừ của nền tảng qua API và nhận danh sách thu nhập bị ảnh hưởng.
   *
   * @param platformId - Khóa chính nền tảng thu nhập liên quan.
   * @param rateId - Khóa chính `rateId` dùng để định vị bản ghi liên quan.
   * @returns Giao dịch bị ảnh hưởng sau khi xóa mốc.
   */
  async remove(platformId: string, rateId: string): Promise<PlatformTaxRateMutation> {
    return (
      await apiClient.delete<PlatformTaxRateMutation>(
        FINANCE_API_ENDPOINTS.platformTaxRate(platformId, rateId),
      )
    ).data;
  },
};
