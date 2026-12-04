/** Mã lỗi phía client, dùng chung cho API, trạng thái lỗi và quyết định retry query. */
export const CLIENT_ERROR_CODES = {
  network: "NETWORK_ERROR",
  timeout: "TIMEOUT",
  invalidResponse: "INVALID_RESPONSE",
  cancelled: "REQUEST_CANCELLED",
} as const;
