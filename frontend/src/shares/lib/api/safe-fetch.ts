import { CLIENT_ERROR_CODES } from "@/shares/constants/client-error-codes";

import { ApiError } from "./api-error";

const TIMEOUT_REASON = "timeout";
const DEFAULT_SAFE_FETCH_TIMEOUT_MS = 5000;

/**
 * Tạo lỗi hết thời gian dùng chung cho HTTP và các SDK không nhận AbortSignal.
 *
 * @returns ApiError có mã timeout chuẩn để UI hiển thị trạng thái thử lại.
 */
function createTimeoutError(): ApiError {
  return new ApiError({ status: 0, code: CLIENT_ERROR_CODES.timeout, message: "Request timeout" });
}

/**
 * Giới hạn chờ một promise, nhận cả lỗi trả muộn; không tự hủy tác vụ dùng chung phía dưới.
 *
 * @param pending - Tác vụ đã bắt đầu, có thể còn chạy sau khi caller hết thời gian chờ.
 * @param timeoutMs - Ngân sách tính bằng ms; mặc định 5 giây cho dịch vụ ngoài.
 * @param onTimeout - Tùy chọn dừng transport do caller sở hữu; không dùng để hủy SDK dùng chung.
 * @returns Kết quả nếu tác vụ hoàn tất đúng hạn.
 * @throws ApiError Khi hết hạn.
 * @throws Error Khi pending hoặc callback onTimeout lỗi; lỗi gốc được truyền nguyên trạng.
 */
export async function waitWithTimeout<T>(
  pending: Promise<T>,
  timeoutMs = DEFAULT_SAFE_FETCH_TIMEOUT_MS,
  onTimeout?: () => void,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      try {
        onTimeout?.();
      } catch (error) {
        reject(error);
        return;
      }
      reject(createTimeoutError());
    }, timeoutMs);
  });
  try {
    return await Promise.race([pending, deadline]);
  } finally {
    clearTimeout(timer);
  }
}

/** Tùy chọn cho `safeFetch` khi gọi API ngoài hoặc URL tùy biến. */
export interface SafeFetchOptions {
  /** Tín hiệu hủy từ bên gọi (như React Query), không truyền thẳng vào `fetch`. */
  signal?: AbortSignal;
  /** Thời gian chờ tối đa (ms); mặc định `5000`. */
  timeoutMs?: number;
  /** Các tùy chọn `RequestInit` bổ sung (không gồm `signal`). */
  init?: Omit<RequestInit, "signal">;
}

/**
 * Tạo lỗi `ApiError` đại diện cho trường hợp người gọi hủy request.
 *
 * @returns Lỗi `ApiError` với mã `CLIENT_ERROR_CODES.cancelled`.
 */
export function createCancelledError(): ApiError {
  return new ApiError({
    status: 0,
    code: CLIENT_ERROR_CODES.cancelled,
    message: "Request cancelled",
  });
}

/**
 * Dừng chờ promise khi caller hủy, không hủy tác vụ dùng chung và vẫn nhận lỗi phát sinh muộn.
 *
 * @param pending - Tác vụ đang chạy, có thể được các caller khác cùng chờ.
 * @param signal - Tín hiệu hủy của riêng caller; bỏ trống thì trả promise gốc.
 * @returns Kết quả tác vụ hoặc lỗi REQUEST_CANCELLED ngay khi signal bị hủy.
 * @throws ApiError Khi caller hủy; lỗi khác của pending được truyền nguyên trạng.
 */
export function waitWithSignal<T>(pending: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return pending;
  return new Promise<T>((resolve, reject) => {
    /** Dừng chờ của caller, không hủy tác vụ dùng chung phía dưới. */
    const onAbort = () => {
      signal.removeEventListener("abort", onAbort);
      reject(createCancelledError());
    };
    // Đăng ký cả hai nhánh trước khi kiểm signal để tác vụ đã tạo không rò rejection muộn.
    void pending.then(
      (value) => {
        signal.removeEventListener("abort", onAbort);
        resolve(value);
      },
      (error: unknown) => {
        signal.removeEventListener("abort", onAbort);
        reject(error);
      },
    );
    if (signal.aborted) onAbort();
    else signal.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * Gọi `fetch` an toàn với `AbortSignal` từ React Query và timeout nội bộ.
 *
 * Không truyền thẳng `signal` ngoài vào `fetch` để tránh Next.js dev báo lỗi
 * `Runtime AbortError: signal is aborted without reason` khi query bị hủy lúc unmount.
 *
 * @param input URL hoặc đối tượng `RequestInfo` cần gọi.
 * @param options Tùy chọn `signal`, `timeoutMs` và `init`.
 * @param options.signal - Tín hiệu hủy từ bên gọi (như React Query), không truyền thẳng vào `fetch`.
 * @param options.timeoutMs - Thời gian chờ tối đa (ms); mặc định `5000`.
 * @param options.init - Các tùy chọn `RequestInit` bổ sung (không gồm `signal`).
 * @returns Đối tượng `Response` từ `fetch` khi hoàn tất trước khi hủy hoặc hết giờ.
 * @throws {ApiError} Ném `ApiError` khi bị hủy (`cancelled`), hết giờ (`timeout`) hoặc lỗi mạng (`network`).
 */
export async function safeFetch(
  input: RequestInfo | URL,
  options: SafeFetchOptions = {},
): Promise<Response> {
  return safeFetchWithResponse(input, options, async (response) => response);
}

/**
 * Tải response và đọc body trong cùng deadline; hủy từ caller chỉ dừng chờ kết quả.
 *
 * @param input - URL hoặc RequestInfo cần gọi.
 * @param options - Signal, deadline và RequestInit, giống safeFetch.
 * @param readResponse - Hàm đọc JSON/Blob hoặc dữ liệu khác trước khi request được coi là hoàn tất.
 * @param options.signal - Tín hiệu hủy từ bên gọi (như React Query), không truyền thẳng vào `fetch`.
 * @param options.timeoutMs - Thời gian chờ tối đa (ms); mặc định `5000`.
 * @param options.init - Các tùy chọn `RequestInit` bổ sung (không gồm `signal`).
 * @returns Kết quả reader khi cả tải response và đọc body hoàn tất trong deadline.
 * @throws ApiError Khi bị hủy, hết thời gian, lỗi mạng hoặc reader ném lỗi ApiError.
 */
export async function safeFetchWithResponse<T>(
  input: RequestInfo | URL,
  options: SafeFetchOptions,
  readResponse: (response: Response) => Promise<T>,
): Promise<T> {
  const { signal, timeoutMs = DEFAULT_SAFE_FETCH_TIMEOUT_MS, init } = options;
  if (signal?.aborted) throw createCancelledError();

  const controller = new AbortController();
  const request = fetch(input, { ...init, signal: controller.signal }).then(readResponse);

  try {
    // Hủy của caller chỉ dừng chờ. Promise deadline vẫn sống để dừng fetch nền/reader khi cần.
    return await waitWithSignal(
      waitWithTimeout(request, timeoutMs, () => controller.abort(TIMEOUT_REASON)),
      signal,
    );
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (controller.signal.reason === TIMEOUT_REASON) {
      throw createTimeoutError();
    }
    throw new ApiError({ status: 0, code: CLIENT_ERROR_CODES.network, message: "Network error" });
  }
}
