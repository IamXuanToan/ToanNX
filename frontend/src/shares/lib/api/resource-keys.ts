/**
 * Query key chuẩn của một tài nguyên: `[module, resource, ...]`. Invalidate `all` là làm mới cả tài nguyên.
 *
 * ```ts
 * export const shortLinkKeys = createResourceKeys("utilities", "short-links");
 * useQuery({ queryKey: shortLinkKeys.list(filters), ... });
 * ```
 *
 * @param module - Mã module FE.
 * @param resource - Tên tài nguyên.
 * @returns Bộ khóa giữ literal type của module/resource để caller mở rộng mà không đổi kiểu tiền tố.
 */
export function createResourceKeys<TModule extends string, TResource extends string>(
  module: TModule,
  resource: TResource,
) {
  const all = [module, resource] as const;
  return {
    all,
    /**
     * Gom mọi danh sách để làm mới theo tài nguyên mà không chạm chi tiết.
     *
     * @returns Tiền tố khóa danh sách.
     */
    lists: () => [...all, "list"] as const,
    /**
     * Tách cache danh sách theo đầy đủ bộ lọc/phân trang.
     *
     * @param filters - Tham số đầu vào của danh sách.
     * @returns Khóa danh sách gồm bộ lọc.
     */
    list: (filters: object) => [...all, "list", filters] as const,
    /**
     * Tách danh mục chọn khỏi danh sách phân trang.
     *
     * @param filters - Điều kiện danh mục; mặc định lấy toàn bộ.
     * @returns Khóa các lựa chọn theo bộ lọc.
     */
    options: (filters: object = {}) => [...all, "options", filters] as const,
    /**
     * Tách cache một bản ghi theo ID.
     *
     * @param id - ID của bản ghi cần đọc.
     * @returns Khóa chi tiết của tài nguyên.
     */
    detail: (id: string) => [...all, "detail", id] as const,
    /**
     * Tách lịch sử bản ghi khỏi dữ liệu chi tiết hiện tại.
     *
     * @param id - ID của bản ghi cần đọc lịch sử.
     * @returns Khóa lịch sử của tài nguyên.
     */
    history: (id: string) => [...all, "history", id] as const,
  };
}

/** Bộ khóa chung của hook CRUD, suy ra từ factory để không lặp contract. */
export type ResourceKeys = ReturnType<typeof createResourceKeys>;
