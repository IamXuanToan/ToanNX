import { ApiError, CLIENT_ERROR_CODES } from "./api-error";

const TIMEOUT_REASON = "request-timeout";
const DEFAULT_SAFE_FETCH_TIMEOUT_MS = 5000;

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
function createCancelledError(): ApiError {
  return new ApiError({
    status: 0,
    code: CLIENT_ERROR_CODES.cancelled,
    message: "Request cancelled",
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
 * @returns Đối tượng `Response` từ `fetch` khi hoàn tất trước khi hủy hoặc hết giờ.
 * @throws {ApiError} Ném `ApiError` khi bị hủy (`cancelled`), hết giờ (`timeout`) hoặc lỗi mạng (`network`).
 */
export async function safeFetch(
  input: RequestInfo | URL,
  options: SafeFetchOptions = {},
): Promise<Response> {
  const { signal, timeoutMs = DEFAULT_SAFE_FETCH_TIMEOUT_MS, init } = options;
  if (signal?.aborted) throw createCancelledError();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(TIMEOUT_REASON), timeoutMs);

  let onAbort: (() => void) | undefined;
  const cancelled = new Promise<never>((_, reject) => {
    onAbort = () => reject(createCancelledError());
    signal?.addEventListener("abort", onAbort, { once: true });
  });

  const request = fetch(input, { ...init, signal: controller.signal });
  // Tránh unhandled rejection nếu `cancelled` thắng cuộc đua trước khi `request` kết thúc.
  void request.catch(() => undefined);

  try {
    return await Promise.race([request, cancelled]);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (controller.signal.reason === TIMEOUT_REASON) {
      throw new ApiError({
        status: 0,
        code: CLIENT_ERROR_CODES.timeout,
        message: "Request timeout",
      });
    }
    throw new ApiError({ status: 0, code: CLIENT_ERROR_CODES.network, message: "Network error" });
  } finally {
    clearTimeout(timeout);
    if (onAbort) signal?.removeEventListener("abort", onAbort);
  }
}
