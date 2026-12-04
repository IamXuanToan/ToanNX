/** Thông tin phân trang từ backend (đã chuyển camelCase). */
export type Pagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

/** Meta chuẩn của response thành công. */
export type ApiMeta = {
  requestId: string | null;
  timestamp: string;
  pagination?: Pagination;
};

/** Kết quả một request thành công. */
export type ApiResult<T> = {
  data: T;
  meta: ApiMeta;
};

/** Tùy chọn gửi request của API client dùng chung cho service. */
export type RequestOptions = {
  /** Query camelCase; bỏ giá trị trống, mảng được nối bằng dấu phẩy trước khi mã hóa URL. */
  query?: Record<string, string | number | boolean | readonly string[] | null | undefined>;
  /** JSON camelCase hoặc FormData/Blob/URLSearchParams/ArrayBuffer gửi nguyên trạng. */
  body?: unknown;
  /** Tín hiệu hủy chờ kết quả từ React Query. */
  signal?: AbortSignal;
  /** Khóa giữ nguyên toàn bộ nội dung bên trong khi chuyển đổi case. */
  opaqueKeys?: readonly string[];
  /** Timeout riêng tính bằng ms, mặc định từ env.apiTimeoutMs. */
  timeoutMs?: number;
  /** Chính sách redirect của fetch; dùng manual khi chỉ kiểm quyền mở file mà không tải đích. */
  redirect?: RequestRedirect;
};

/** Danh sách có phân trang. */
export type Paginated<T> = {
  items: T[];
  pagination: Pagination;
};

/**
 * Tham số danh sách chuẩn của mọi ViewSet (BE `CoreModelViewSet`).
 * Có `page`/`pageSize` thì BE phân trang; không có thì BE trả **toàn bộ** (danh mục, ô chọn).
 */
export type ListParams = {
  search?: string;
  ordering?: string;
  page?: number;
  pageSize?: number;
};

/** Một mục lịch sử thay đổi (BE `CoreJournalEntryResponseSerializer`). */
export type HistoryEntry = {
  id: string;
  createdAt: string;
  action: "CREATE" | "UPDATE" | "DELETE" | "EVENT";
  /** Mã sự kiện khi `action = EVENT` (ví dụ `system.role_assigned`). */
  event: string;
  /** Mã tài nguyên theo định dạng `<module>.<model>` để nhận diện đối tượng trong lịch sử. */
  resource: string;
  objectId: string;
  objectLabel: string;
  actorId: string | null;
  actorLabel: string;
  actorDisplayName: string;
  /** `{field: [cũ, mới]}`; field ẩn là `***`. Khóa giữ nguyên tên field của BE. */
  changes: Record<string, [unknown, unknown]>;
  /** Request id của thao tác (đối chiếu log). */
  requestId: string;
};
