import { apiClient } from "@/shares/lib/api/api-client";

import { FINANCE_API_ENDPOINTS } from "../constants/api-endpoints";
import type { SepayImportResult, SepayPreviewRow, SepayStatus } from "../types/sepay.types";

/** Service kết nối SePay của chính mình (BE `finance/services/sepay_connection_service.py`, import). */
export const sepayConnectionService = {
  /**
   * Thực hiện thao tác `status` trên API kết nối SePay, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param signal - AbortSignal do React Query hoặc caller cung cấp để hủy request.
   * @returns Promise chứa trạng thái kết nối SePay, cấu hình webhook và thông tin đồng bộ/lỗi hiện tại.
   */
  async status(signal?: AbortSignal): Promise<SepayStatus> {
    return (await apiClient.get<SepayStatus>(FINANCE_API_ENDPOINTS.sepayConnection, { signal }))
      .data;
  },

  /**
   * Lưu dữ liệu hiện tại qua luồng cập nhật được cấu hình.
   *
   * @param input - Token (chỉ ghi) và/hoặc bật tắt.
   * @param input.token - Token cần đăng ký hoặc xác thực cho thao tác hiện tại.
   * @param input.isActive - Trạng thái kích hoạt mới cần áp dụng.
   * @returns Trạng thái mới.
   */
  async save(input: { token?: string; isActive?: boolean }): Promise<SepayStatus> {
    return (await apiClient.put<SepayStatus>(FINANCE_API_ENDPOINTS.sepayConnection, input)).data;
  },

  /**
   * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
   */
  async remove(): Promise<void> {
    await apiClient.delete(FINANCE_API_ENDPOINTS.sepayConnection);
  },

  /**
   * Kiểm dữ liệu hoặc trạng thái kết nối và cập nhật kết quả hiển thị.
   *
   * @returns Số tài khoản ngân hàng liên kết.
   */
  async test(): Promise<number> {
    return (
      await apiClient.post<{ bankAccountCount: number }>(FINANCE_API_ENDPOINTS.sepayConnectionTest)
    ).data.bankAccountCount;
  },

  /**
   * Thực hiện thao tác `rotateSecret` trên API kết nối SePay, chuyển tiếp dữ liệu và signal của caller.
   *
   * @returns Promise chứa trạng thái SePay sau khi API đổi khóa webhook.
   */
  async rotateSecret(): Promise<SepayStatus> {
    return (await apiClient.post<SepayStatus>(FINANCE_API_ENDPOINTS.sepaySecretRotate)).data;
  },

  /**
   * Thực hiện thao tác `preview` trên API kết nối SePay, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param dateFrom - Ngày bắt đầu khoảng cần lọc hoặc nhập dữ liệu.
   * @param dateTo - Ngày kết thúc khoảng cần lọc hoặc nhập dữ liệu.
   * @returns Promise chứa các dòng SepayPreviewRow dự kiến nhập trong khoảng dateFrom đến dateTo.
   */
  async preview(dateFrom: string, dateTo: string): Promise<SepayPreviewRow[]> {
    return (
      await apiClient.post<SepayPreviewRow[]>(FINANCE_API_ENDPOINTS.sepayPreview, {
        dateFrom,
        dateTo,
      })
    ).data;
  },

  /**
   * Thực hiện thao tác `import` trên API kết nối SePay, chuyển tiếp dữ liệu và signal của caller.
   *
   * @param dateFrom - Ngày bắt đầu khoảng cần lọc hoặc nhập dữ liệu.
   * @param dateTo - Ngày kết thúc khoảng cần lọc hoặc nhập dữ liệu.
   * @param ids - Danh sách khóa chính các bản ghi được chọn.
   * @returns Promise chứa số dòng được tạo, cập nhật và bỏ qua trong lượt nhập giao dịch đã chọn.
   */
  async import(dateFrom: string, dateTo: string, ids: string[]): Promise<SepayImportResult> {
    return (
      await apiClient.post<SepayImportResult>(FINANCE_API_ENDPOINTS.sepayImport, {
        dateFrom,
        dateTo,
        ids,
      })
    ).data;
  },
};
