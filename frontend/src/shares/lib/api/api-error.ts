import { CLIENT_ERROR_CODES } from "@/shares/constants/client-error-codes";

/** Lỗi API đã chuẩn hóa từ response `{ success: false, error: {...} }`. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Record<string, unknown>;
  readonly requestId: string | null;

  /**
   * Khởi tạo lỗi API.
   *
   * @param init - Thông tin lỗi.
   * @param init.status - Trạng thái dùng để lọc hoặc cập nhật bản ghi.
   * @param init.code - Mã định danh cần tra cứu hoặc đối chiếu.
   * @param init.message - Nội dung thông báo hoặc văn bản cần hiển thị.
   * @param init.details - Chi tiết lỗi hoặc metadata bổ sung theo contract của request.
   * @param init.requestId - Mã request dùng để đối chiếu phản hồi lỗi với log backend.
   */
  constructor(init: {
    status: number;
    code: string;
    message: string;
    details?: Record<string, unknown>;
    requestId?: string | null;
  }) {
    super(init.message);
    this.name = "ApiError";
    this.status = init.status;
    this.code = init.code;
    this.details = init.details ?? {};
    this.requestId = init.requestId ?? null;
  }

  /**
   * Lỗi theo field (VALIDATION_ERROR) dạng `{ field: [messages] }`.
   *
   * @returns Map field → thông báo đầu tiên.
   */
  fieldErrors(): Record<string, string> {
    const result: Record<string, string> = {};
    for (const [field, value] of Object.entries(this.details)) {
      if (Array.isArray(value) && typeof value[0] === "string") result[field] = value[0];
    }
    return result;
  }
}

/**
 * Kiểm tra một giá trị có phải ApiError.
 *
 * @param error - Giá trị bất kỳ.
 * @returns True nếu là ApiError.
 */
export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/**
 * Nhận diện kết quả bị hủy để caller bỏ qua phản hồi đã hết vòng đời.
 *
 * @param error - Giá trị được bắt ở nhánh lỗi của request hoặc mutation.
 * @returns True nếu lỗi API có mã hủy request chuẩn của client.
 */
export function isCancelledError(error: unknown): error is ApiError {
  return isApiError(error) && error.code === CLIENT_ERROR_CODES.cancelled;
}
