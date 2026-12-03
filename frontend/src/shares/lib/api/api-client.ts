import { env } from "@/shares/config/env";
import { AUTH_ERROR_CODES } from "@/shares/constants/auth-error-codes";
import { CLIENT_ERROR_CODES } from "@/shares/constants/client-error-codes";
import type { ApiMeta, ApiResult, RequestOptions } from "@/shares/types/api.types";
import { useAuthStore } from "@/store/auth-store";

import { ApiError } from "./api-error";
import { PATHS_WITHOUT_REFRESH, SESSION_API_PATHS } from "./session-paths";
import { keysToCamel, keysToSnake, toSnakeKey } from "./case-conversion";
import { CSRF_HEADER_NAME, ensureCsrfToken } from "./csrf";
import { createCancelledError, safeFetchWithResponse, waitWithSignal } from "./safe-fetch";

/** Các method HTTP được API client hỗ trợ. */
type HttpMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

const SAFE_METHODS: readonly HttpMethod[] = ["GET"];
/** Kiểu dữ liệu cần đọc; raw dùng cho endpoint file/redirect. */
type BodyKind = "json" | "blob" | "raw";
/** Response kèm body đã đọc trong deadline của transport. */
type ReceivedResponse = { response: Response; payload?: unknown; blob?: Blob };

/** Mã 401 có thể khắc phục bằng refresh. */
const REFRESHABLE_CODES: ReadonlySet<string> = new Set([
  AUTH_ERROR_CODES.tokenExpired,
  AUTH_ERROR_CODES.tokenInvalid,
  AUTH_ERROR_CODES.notAuthenticated,
  AUTH_ERROR_CODES.sessionInvalid,
]);

let refreshInFlight: Promise<boolean> | null = null;

/**
 * Ghép endpoint với API base và chuẩn hóa query của service.
 *
 * @param path - Endpoint bắt đầu bằng /, tương đối với API base.
 * @param query - Tham số camelCase; mảng nối bằng dấu phẩy, bỏ giá trị trống/null/undefined.
 * @returns URL đầy đủ với query đã mã hóa.
 */
function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const params = new URLSearchParams();
  for (const [key, raw] of Object.entries(query ?? {})) {
    const value = Array.isArray(raw) ? raw.join(",") : raw;
    if (value !== undefined && value !== null && value !== "") {
      params.set(toSnakeKey(key), String(value));
    }
  }
  const search = params.toString();
  return `${env.apiBaseUrl}${path}${search ? `?${search}` : ""}`;
}

/**
 * Xác định body nhị phân hoặc form không được đổi case/mã hóa JSON.
 *
 * @param body - Giá trị body do service gửi vào.
 * @returns True với FormData, Blob, URLSearchParams hoặc ArrayBuffer.
 */
function isRawBody(body: unknown): body is BodyInit {
  return (
    body instanceof FormData ||
    body instanceof Blob ||
    body instanceof URLSearchParams ||
    body instanceof ArrayBuffer
  );
}

/**
 * Gửi một request có cookie, CSRF, timeout và tín hiệu hủy chờ kết quả.
 *
 * @param method - Method HTTP cần gửi.
 * @param path - Endpoint tương đối với API base.
 * @param options - Body/query, opaqueKeys, signal và timeout; mặc định timeout từ env.
 * @param bodyKind - JSON, Blob hoặc response thô; mặc định JSON.
 * @param options.query - Query camelCase; bỏ giá trị trống, mảng được nối bằng dấu phẩy trước khi mã hóa URL.
 * @param options.body - JSON camelCase hoặc FormData/Blob/URLSearchParams/ArrayBuffer gửi nguyên trạng.
 * @param options.signal - Tín hiệu hủy chờ kết quả từ React Query.
 * @param options.opaqueKeys - Khóa giữ nguyên toàn bộ nội dung bên trong khi chuyển đổi case.
 * @param options.timeoutMs - Timeout riêng tính bằng ms, mặc định từ env.apiTimeoutMs.
 * @param options.redirect - Chính sách redirect của fetch; dùng manual khi chỉ kiểm quyền mở file mà không tải đích.
 * @returns Response và body đã đọc trong deadline, chưa xử lý lỗi nghiệp vụ.
 * @throws ApiError Khi bị hủy, hết thời gian hoặc lỗi mạng.
 */
async function send(
  method: HttpMethod,
  path: string,
  options: RequestOptions,
  bodyKind: BodyKind = "json",
): Promise<ReceivedResponse> {
  if (options.signal?.aborted) throw createCancelledError();
  const headers = new Headers({ Accept: "application/json", "X-Request-ID": crypto.randomUUID() });
  let body: BodyInit | undefined;
  if (options.body !== undefined) {
    if (isRawBody(options.body)) {
      body = options.body;
    } else {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(keysToSnake(options.body, { opaqueKeys: options.opaqueKeys }));
    }
  }
  if (!SAFE_METHODS.includes(method)) {
    const token = await ensureCsrfToken();
    if (token) headers.set(CSRF_HEADER_NAME, token);
  }

  return safeFetchWithResponse(
    buildUrl(path, options.query),
    {
      signal: options.signal,
      timeoutMs: options.timeoutMs ?? env.apiTimeoutMs,
      init: { method, headers, body, credentials: "include", redirect: options.redirect },
    },
    async (response): Promise<ReceivedResponse> => {
      if (
        response.status === 204 ||
        (bodyKind === "raw" && (response.ok || response.type === "opaqueredirect"))
      ) {
        return { response };
      }
      if (bodyKind === "blob" && response.ok) return { response, blob: await response.blob() };
      // JSON sai đi qua parse để giữ INVALID_RESPONSE và request ID như trước.
      const payload: unknown = await response.json().catch(() => undefined);
      return { response, payload };
    },
  );
}

/**
 * Kiểm envelope và chuyển response JSON về kết quả hoặc lỗi chuẩn của client.
 *
 * @param received - Response và JSON đã đọc trong deadline của transport.
 * @param opaqueKeys - Các khóa giữ nguyên nội dung JSON nghiệp vụ khi đổi case.
 * @returns Data/meta camelCase; response 204 có data undefined.
 * @throws ApiError Khi response sai cấu trúc, JSON hỏng hoặc backend báo lỗi.
 */
async function parse<T>(
  received: ReceivedResponse,
  opaqueKeys?: readonly string[],
): Promise<ApiResult<T>> {
  const { response, payload } = received;
  if (response.status === 204) {
    return {
      data: undefined as T,
      meta: { requestId: response.headers.get("X-Request-ID"), timestamp: "" },
    };
  }
  const body = payload as {
    success?: boolean;
    data?: unknown;
    meta?: unknown;
    error?: Record<string, unknown>;
  };
  // JSON hợp lệ vẫn có thể là null/primitive hoặc response ngoài contract của API.
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    typeof body.success !== "boolean" ||
    (body.success && !Object.hasOwn(body, "data"))
  ) {
    throw new ApiError({
      status: response.status,
      code: CLIENT_ERROR_CODES.invalidResponse,
      message: "Invalid response",
      requestId: response.headers.get("X-Request-ID"),
    });
  }
  if (!response.ok || body.success === false) {
    const error = body.error ?? {};
    throw new ApiError({
      status: response.status,
      code: String(error.code ?? CLIENT_ERROR_CODES.invalidResponse),
      message: String(error.message ?? response.statusText),
      details: (error.details as Record<string, unknown>) ?? {},
      requestId: (error.request_id as string | null) ?? response.headers.get("X-Request-ID"),
    });
  }
  return {
    data: keysToCamel<T>(body.data, { opaqueKeys }),
    meta: keysToCamel<ApiMeta>(body.meta ?? {}),
  };
}

/**
 * Đọc mã lỗi từ JSON đã nhận, không clone hoặc đọc lại stream response.
 *
 * @param received - Response kèm payload, có thể thiếu khi server trả JSON hỏng.
 * @returns Mã lỗi dạng chuỗi, hoặc undefined khi sai envelope.
 */
function responseErrorCode(received: ReceivedResponse): string | undefined {
  const body = received.payload as { error?: { code?: unknown } } | null | undefined;
  const code = body?.error?.code;
  return typeof code === "string" ? code : undefined;
}

/**
 * Làm mới phiên bằng refresh cookie (single-flight: nhiều 401 cùng lúc chỉ gọi refresh một lần).
 * 409 AUTH_REFRESH_CONFLICT nghĩa là tab/request khác vừa xoay vòng token → cookie đã mới, coi là thành công.
 *
 * @returns True nếu phiên còn hiệu lực.
 * @throws ApiError Khi mạng, CSRF hoặc máy chủ lỗi tạm; không coi các lỗi này là phiên hết hạn.
 */
export function refreshSession(): Promise<boolean> {
  refreshInFlight ??= (async () => {
    // Endpoint refresh nằm trong PATHS_WITHOUT_REFRESH nên dùng chung nhánh phục hồi CSRF
    // mà không lặp refresh. Chỉ 401 chứng minh mất phiên; lỗi tạm phải cho UI thử lại.
    const received = await responseFor("POST", SESSION_API_PATHS.refresh);
    if (received.response.status === 401) return false;
    if (
      received.response.status === 409 &&
      responseErrorCode(received) === AUTH_ERROR_CODES.refreshConflict
    ) {
      return true;
    }
    await parse<unknown>(received);
    return true;
  })().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

/**
 * Gửi request và thử lại có giới hạn khi CSRF hoặc phiên cần làm mới.
 *
 * @param method - Method HTTP ban đầu, được giữ nguyên khi thử lại.
 * @param path - Endpoint; các endpoint auth được loại khỏi vòng refresh theo cấu hình.
 * @param options - Tùy chọn request, mặc định rỗng.
 * @param bodyKind - JSON, Blob hoặc response thô, mặc định JSON.
 * @param options.query - Query camelCase; bỏ giá trị trống, mảng được nối bằng dấu phẩy trước khi mã hóa URL.
 * @param options.body - JSON camelCase hoặc FormData/Blob/URLSearchParams/ArrayBuffer gửi nguyên trạng.
 * @param options.signal - Tín hiệu hủy chờ kết quả từ React Query.
 * @param options.opaqueKeys - Khóa giữ nguyên toàn bộ nội dung bên trong khi chuyển đổi case.
 * @param options.timeoutMs - Timeout riêng tính bằng ms, mặc định từ env.apiTimeoutMs.
 * @param options.redirect - Chính sách redirect của fetch; dùng manual khi chỉ kiểm quyền mở file mà không tải đích.
 * @returns Response cuối kèm body; chỉ refresh trả 401 mới đánh dấu hết phiên trong store.
 * @throws ApiError Khi request bị hủy hoặc lỗi mạng/CSRF/máy chủ không phục hồi được.
 */
async function responseFor(
  method: HttpMethod,
  path: string,
  options: RequestOptions = {},
  bodyKind: BodyKind = "json",
): Promise<ReceivedResponse> {
  let received = await send(method, path, options, bodyKind);
  // CSRF có thể đã xoay vòng sau đăng nhập; chỉ lấy lại và thử thêm một lần.
  if (
    received.response.status === 403 &&
    responseErrorCode(received) === AUTH_ERROR_CODES.csrfFailed
  ) {
    await ensureCsrfToken(true);
    received = await send(method, path, options, bodyKind);
  }
  // 401 xảy ra trước nghiệp vụ, nên thử lại POST/PATCH sau refresh không gây ghi trùng.
  if (received.response.status === 401 && !PATHS_WITHOUT_REFRESH.includes(path)) {
    const code = responseErrorCode(received);
    if (code && REFRESHABLE_CODES.has(code)) {
      const refreshed = await refreshSession();
      // Query đã bỏ khi unmount/xóa cache không được phát cảnh báo muộn cho phiên mới.
      if (options.signal?.aborted) throw createCancelledError();
      if (refreshed) {
        received = await send(method, path, options, bodyKind);
      } else {
        useAuthStore.getState().markSessionExpired();
      }
    }
  }
  return received;
}

/**
 * Điều phối request JSON qua xác thực rồi giải envelope.
 *
 * @param method - Method HTTP.
 * @param path - Endpoint tương đối với API base.
 * @param options - Tùy chọn request, mặc định rỗng.
 * @param options.query - Query camelCase; bỏ giá trị trống, mảng được nối bằng dấu phẩy trước khi mã hóa URL.
 * @param options.body - JSON camelCase hoặc FormData/Blob/URLSearchParams/ArrayBuffer gửi nguyên trạng.
 * @param options.signal - Tín hiệu hủy chờ kết quả từ React Query.
 * @param options.opaqueKeys - Khóa giữ nguyên toàn bộ nội dung bên trong khi chuyển đổi case.
 * @param options.timeoutMs - Timeout riêng tính bằng ms, mặc định từ env.apiTimeoutMs.
 * @param options.redirect - Chính sách redirect của fetch; dùng manual khi chỉ kiểm quyền mở file mà không tải đích.
 * @returns Data và meta đã chuẩn hóa; lỗi được truyền về caller dưới dạng ApiError.
 */
async function request<T>(
  method: HttpMethod,
  path: string,
  options: RequestOptions = {},
): Promise<ApiResult<T>> {
  return parse<T>(
    await waitWithSignal(responseFor(method, path, options), options.signal),
    options.opaqueKeys,
  );
}

/**
 * Tải tệp nhị phân qua cùng cơ chế xác thực và xử lý lỗi của request JSON.
 *
 * @param path - Endpoint tải tệp tương đối với API base.
 * @param options - Query/signal/timeout, mặc định rỗng.
 * @param options.query - Query camelCase; bỏ giá trị trống, mảng được nối bằng dấu phẩy trước khi mã hóa URL.
 * @param options.body - JSON camelCase hoặc FormData/Blob/URLSearchParams/ArrayBuffer gửi nguyên trạng.
 * @param options.signal - Tín hiệu hủy chờ kết quả từ React Query.
 * @param options.opaqueKeys - Khóa giữ nguyên toàn bộ nội dung bên trong khi chuyển đổi case.
 * @param options.timeoutMs - Timeout riêng tính bằng ms, mặc định từ env.apiTimeoutMs.
 * @param options.redirect - Chính sách redirect của fetch; dùng manual khi chỉ kiểm quyền mở file mà không tải đích.
 * @returns Blob của response thành công; response lỗi được giải bằng envelope JSON.
 */
async function requestBlob(path: string, options: RequestOptions = {}): Promise<Blob> {
  const received = await waitWithSignal(responseFor("GET", path, options, "blob"), options.signal);
  if (!received.response.ok) await parse<never>(received, options.opaqueKeys);
  return received.blob ?? new Blob();
}

/** Client API tập trung. Service của module dùng client này; component, hook không gọi trực tiếp. */
export const apiClient = {
  getBlob: requestBlob,
  /**
   * Đọc response thô cho endpoint tệp/redirect, vẫn có timeout và silent refresh.
   *
   * @param path - Endpoint tương đối với API base.
   * @param options - Query, signal, timeout và chính sách redirect; mặc định fetch tự theo redirect.
   * @param allowedErrorStatuses - Các mã lỗi caller chủ động phân loại; mặc định lỗi HTTP được ném.
   * @returns Response thành công/redirect hoặc mã lỗi được caller cho phép; body lỗi đọc trong deadline.
   * @throws ApiError Khi mạng, timeout hoặc lỗi HTTP ngoài danh sách cho phép.
   */
  getResponse: async (
    path: string,
    options?: RequestOptions,
    allowedErrorStatuses: readonly number[] = [],
  ): Promise<Response> => {
    const received = await waitWithSignal(
      responseFor("GET", path, options, "raw"),
      options?.signal,
    );
    if (
      !received.response.ok &&
      received.response.type !== "opaqueredirect" &&
      !allowedErrorStatuses.includes(received.response.status)
    ) {
      await parse<never>(received, options?.opaqueKeys);
    }
    return received.response;
  },
  /**
   * Đọc dữ liệu JSON qua API.
   *
   * @param path - Endpoint cần đọc.
   * @param options - Query, signal, timeout và các tùy chọn chuyển đổi case.
   * @returns Kết quả JSON đã chuẩn hóa.
   */
  get: <T>(path: string, options?: RequestOptions) => request<T>("GET", path, options),
  /**
   * Gửi body JSON hoặc body thô bằng POST.
   *
   * @param path - Endpoint nhận dữ liệu.
   * @param body - Dữ liệu tạo hoặc thao tác tùy biến.
   * @param options - Tùy chọn request bổ sung.
   * @returns Kết quả JSON đã chuẩn hóa.
   */
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("POST", path, { ...options, body }),
  /**
   * Cập nhật một phần tài nguyên.
   *
   * @param path - Endpoint cần sửa.
   * @param body - Các field cần cập nhật.
   * @param options - Tùy chọn request bổ sung.
   * @returns Kết quả JSON đã chuẩn hóa.
   */
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("PATCH", path, { ...options, body }),
  /**
   * Gửi thao tác thay thế tài nguyên bằng PUT.
   *
   * @param path - Endpoint cần thay thế.
   * @param body - Nội dung thay thế.
   * @param options - Tùy chọn request bổ sung.
   * @returns Kết quả JSON đã chuẩn hóa.
   */
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("PUT", path, { ...options, body }),
  /**
   * Gửi thao tác xóa tài nguyên.
   *
   * @param path - Endpoint cần xóa.
   * @param options - Tùy chọn request bổ sung.
   * @returns Kết quả chuẩn; mặc định data undefined khi backend trả 204.
   */
  delete: <T = void>(path: string, options?: RequestOptions) => request<T>("DELETE", path, options),
};
