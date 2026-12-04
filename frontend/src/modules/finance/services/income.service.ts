import { apiClient } from "@/shares/lib/api/api-client";
import { createCrudService } from "@/shares/lib/api/create-crud-service";

import { FINANCE_API_ENDPOINTS } from "../constants/api-endpoints";
import type { Income, IncomeFilters, IncomeInput } from "../types/income.types";

const crud = createCrudService<Income, IncomeFilters, IncomeInput, IncomeInput, Income>(
  FINANCE_API_ENDPOINTS.incomes,
);

/** Service giao dịch thu nhập (BE `finance/services/income_service.py`). */
export const incomeService = {
  ...crud,

  /**
   * Tải CSV giữ search/owner/bộ lọc hiện tại, bỏ phân trang để xuất toàn bộ kết quả khớp.
   *
   * @param filters - Bộ lọc danh sách; owner của Portal được caller cố định theo người đang đăng nhập.
   * @param signal - Tín hiệu hủy chờ tùy chọn, không chuyển trực tiếp vào fetch.
   * @returns Blob CSV sau silent refresh và kiểm lỗi từ API client.
   */
  exportCsv(filters: IncomeFilters, signal?: AbortSignal): Promise<Blob> {
    const query = { ...filters };
    delete query.page;
    delete query.pageSize;
    return apiClient.getBlob(FINANCE_API_ENDPOINTS.incomeExport, { query, signal });
  },

  /**
   * Nhận diện lại nền tảng cho các giao dịch được chọn.
   *
   * @param ids - Giao dịch, trống để xử lý mọi giao dịch chưa nhận diện.
   * @returns Số giao dịch đổi nền tảng.
   */
  async reclassify(ids: string[]): Promise<number> {
    return (
      await apiClient.post<{ changed: number }>(FINANCE_API_ENDPOINTS.incomeReclassify, { ids })
    ).data.changed;
  },

  /**
   * Tính lại phần khấu trừ theo lịch sử thuế của nền tảng.
   *
   * @param ids - Giao dịch cần xử lý.
   * @param resetManual - True để bỏ thuế nhập tay, mặc định false.
   * @returns Số giao dịch đã tính lại.
   */
  async recalculateTax(ids: string[], resetManual = false): Promise<number> {
    return (
      await apiClient.post<{ changed: number }>(FINANCE_API_ENDPOINTS.incomeRecalculateTax, {
        ids,
        resetManual,
      })
    ).data.changed;
  },

  /**
   * Làm mới tỷ giá tự động của một giao dịch.
   *
   * @param id - Giao dịch dùng tỷ giá tự động.
   * @returns Giao dịch sau khi lấy lại tỷ giá.
   */
  async refreshRate(id: string): Promise<Income> {
    return (await apiClient.post<Income>(FINANCE_API_ENDPOINTS.incomeRefreshRate(id))).data;
  },
};
