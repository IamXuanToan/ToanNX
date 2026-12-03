import type { HistoryEntry, ListParams, Paginated, RequestOptions } from "@/shares/types/api.types";

import { apiClient } from "./api-client";
import { toPaginated } from "./to-paginated";

/** Query không rỗng được API client hỗ trợ, suy ra từ contract request chung. */
type Query = NonNullable<RequestOptions["query"]>;

/**
 * Service CRUD chuẩn cho một ViewSet của BE (`CoreModelViewSet`). Path theo router BE, không khai tay:
 *
 * | Method | Path |
 * | --- | --- |
 * | `list`, `create` | `base` |
 * | `get`, `update`, `delete` | `base/{id}` |
 * | `bulkUpdate`, `bulkDelete` | `base/bulk-update`, `base/bulk-delete` |
 * | `history` | `base/{id}/history` |
 *
 * Module chỉ trải ra và thêm method riêng (vẫn một file một model BE):
 *
 * ```ts
 * export const shortLinkService = {
 * ...createCrudService<ShortLink, ShortLinkFilters, ShortLinkInput>(UTILITIES_API_ENDPOINTS.shortLinks),
 * // method riêng của tài nguyên
 * };
 * ```
 *
 * @param base - Endpoint gốc của tài nguyên (tương đối với `env.apiBasePath`).
 * @param options - `opaqueKeys`: khóa giữ nguyên nội dung khi đổi case (JSON tự do như nội dung Tiptap).
 * @param options.opaqueKeys - Các trường JSON giữ nguyên tên khóa khi chuyển đổi camelCase và snake_case.
 * @returns Các hàm gọi API.
 */
export function createCrudService<
  T,
  F extends ListParams = ListParams,
  C = Partial<T>,
  U = Partial<C>,
  D = T,
>(base: string, options: { opaqueKeys?: readonly string[] } = {}) {
  const { opaqueKeys } = options;
  /**
   * Ghép URL một bản ghi từ endpoint gốc.
   *
   * @param id - UUID của tài nguyên.
   * @returns Endpoint chi tiết của bản ghi.
   */
  const item = (id: string) => `${base}/${id}`;
  return {
    /**
     * Đọc danh sách phân trang theo filter của tài nguyên.
     *
     * @param filters - Bộ lọc gồm page/pageSize khi cần phân trang.
     * @param signal - Tín hiệu hủy chờ kết quả của React Query.
     * @returns Danh sách và thông tin phân trang đã chuẩn hóa.
     */
    async list(filters: F, signal?: AbortSignal): Promise<Paginated<T>> {
      return toPaginated(
        await apiClient.get<T[]>(base, { query: filters as Query, signal, opaqueKeys }),
      );
    },
    /**
     * Đọc toàn bộ danh sách để dùng cho danh mục/ô chọn.
     *
     * @param filters - Bộ lọc không có page/pageSize, mặc định rỗng.
     * @param signal - Tín hiệu hủy chờ kết quả của React Query.
     * @returns Mảng tài nguyên, giữ JSON nghiệp vụ theo opaqueKeys đã cấu hình.
     */
    async listAll(
      filters: Omit<F, "page" | "pageSize"> = {} as F,
      signal?: AbortSignal,
    ): Promise<T[]> {
      return (await apiClient.get<T[]>(base, { query: filters as Query, signal, opaqueKeys })).data;
    },
    /**
     * Đọc chi tiết tài nguyên.
     *
     * @param id - UUID bản ghi.
     * @param signal - Tín hiệu hủy chờ kết quả của React Query.
     * @returns Chi tiết tài nguyên đã chuẩn hóa.
     */
    async get(id: string, signal?: AbortSignal): Promise<D> {
      return (await apiClient.get<D>(item(id), { signal, opaqueKeys })).data;
    },
    /**
     * Tạo tài nguyên mới theo contract input của module.
     *
     * @param input - Dữ liệu tạo mới.
     * @returns Chi tiết bản ghi vừa tạo.
     */
    async create(input: C): Promise<D> {
      return (await apiClient.post<D>(base, input, { opaqueKeys })).data;
    },
    /**
     * Cập nhật một phần tài nguyên.
     *
     * @param id - UUID bản ghi.
     * @param input - Các field cần sửa.
     * @returns Chi tiết bản ghi sau cập nhật.
     */
    async update(id: string, input: U): Promise<D> {
      return (await apiClient.patch<D>(item(id), input, { opaqueKeys })).data;
    },
    /**
     * Xóa tài nguyên qua endpoint của module.
     *
     * @param id - UUID bản ghi cần xóa.
     */
    async delete(id: string): Promise<void> {
      await apiClient.delete(item(id));
    },
    /**
     * Cập nhật nhiều bản ghi theo danh sách được chọn.
     *
     * @param ids - UUID được truyền riêng, không cho patch ghi đè danh sách này.
     * @param patch - Các field chung cần sửa, giữ opaqueKeys khi mã hóa body.
     * @returns Số bản ghi backend cập nhật thành công.
     */
    async bulkUpdate(ids: string[], patch: Record<string, unknown>): Promise<number> {
      return (
        await apiClient.post<{ count: number }>(
          `${base}/bulk-update`,
          { ...patch, ids },
          { opaqueKeys },
        )
      ).data.count;
    },
    /**
     * Xóa nhiều bản ghi trong một transaction của backend.
     *
     * @param ids - UUID của các bản ghi được chọn.
     * @returns Số bản ghi backend đã xóa thành công.
     */
    async bulkDelete(ids: string[]): Promise<number> {
      return (await apiClient.post<{ count: number }>(`${base}/bulk-delete`, { ids })).data.count;
    },
    /**
     * Đọc lịch sử của bản ghi, giữ tên field backend trong changes.
     *
     * @param id - UUID bản ghi cần xem lịch sử.
     * @param signal - Tín hiệu hủy chờ kết quả của React Query.
     * @returns Mảng sự kiện lịch sử đã chuẩn hóa.
     */
    async history(id: string, signal?: AbortSignal): Promise<HistoryEntry[]> {
      return (
        await apiClient.get<HistoryEntry[]>(`${item(id)}/history`, {
          signal,
          opaqueKeys: ["changes"],
        })
      ).data;
    },
  };
}
