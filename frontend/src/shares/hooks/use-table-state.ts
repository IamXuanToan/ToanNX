"use client";

import { useSearchParams } from "next/navigation";

import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "@/shares/constants/pagination";
import { clampSearchQuery } from "@/shares/lib/search-text";

/** State tìm kiếm, phân trang và thứ tự được chuẩn hóa từ URL của một danh sách. */
type TableUrlState = { search: string; page: number; pageSize: number; ordering?: string };

/**
 * Đọc state bảng từ query string (`search`, `page`, `pageSize`, `ordering`).
 *
 * @param params - Query string hiện tại.
 * @param defaults - Giá trị mặc định.
 * @param defaults.pageSize - Số bản ghi trên một trang.
 * @param defaults.ordering - Thứ tự sắp xếp của danh sách.
 * @returns State đã chuẩn hoá.
 */
export function readTableUrlState(
  params: URLSearchParams,
  defaults: { pageSize: number; ordering?: string },
): TableUrlState {
  const page = Number.parseInt(params.get("page") ?? "", 10);
  const pageSize = Number.parseInt(params.get("pageSize") ?? "", 10);
  return {
    search: clampSearchQuery(params.get("search") ?? ""),
    page: Number.isFinite(page) && page > 0 ? page : 1,
    pageSize:
      Number.isFinite(pageSize) && pageSize > 0 && pageSize <= MAX_PAGE_SIZE
        ? pageSize
        : defaults.pageSize,
    ordering: params.get("ordering") || defaults.ordering,
  };
}

/**
 * Ghi state bảng vào query string, bỏ các giá trị mặc định để URL gọn.
 *
 * @param state - State bảng.
 * @param defaults - Giá trị mặc định.
 * @param baseParams - Query hiện có để giữ các tham số ngoài state bảng, mặc định rỗng.
 * @param defaults.pageSize - Số bản ghi trên một trang.
 * @param defaults.ordering - Thứ tự sắp xếp của danh sách.
 * @returns Query string (không có `?`).
 */
export function writeTableUrlState(
  state: TableUrlState,
  defaults: { pageSize: number; ordering?: string },
  baseParams = new URLSearchParams(),
): string {
  const params = new URLSearchParams(baseParams);
  /**
   * Ghi tham số có giá trị hoặc bỏ tham số khi trở về mặc định.
   *
   * @param key - Tên tham số query được quản lý.
   * @param value - Giá trị cần ghi; undefined hoặc chuỗi rỗng thì xóa.
   */
  const assign = (key: string, value: string | undefined) => {
    if (value) params.set(key, value);
    else params.delete(key);
  };
  assign("search", state.search.trim() || undefined);
  assign("page", state.page > 1 ? String(state.page) : undefined);
  assign("pageSize", state.pageSize !== defaults.pageSize ? String(state.pageSize) : undefined);
  assign("ordering", state.ordering !== defaults.ordering ? state.ordering : undefined);
  return params.toString();
}

/**
 * Tách giá trị bộ lọc chọn nhiều trong URL (`a,b`) thành mảng, bỏ trống và trùng.
 *
 * @param raw - Giá trị trên URL.
 * @returns Danh sách giá trị.
 */
export function parseFilterValues(raw: string | undefined): string[] {
  if (!raw) return [];
  return [...new Set(raw.split(",").map((item) => item.trim()))].filter(Boolean);
}

/**
 * Lọc danh sách giá trị theo tập cho phép (giá trị lạ trên URL bị bỏ).
 *
 * @param values - Giá trị đọc từ URL.
 * @param allowed - Giá trị hợp lệ.
 * @returns Giá trị hợp lệ, hoặc `undefined` khi không còn gì (không lọc).
 */
export function pickAllowedValues<V extends string>(
  values: readonly string[],
  allowed: readonly V[],
): V[] | undefined {
  const picked = values.filter((value): value is V =>
    (allowed as readonly string[]).includes(value),
  );
  return picked.length ? picked : undefined;
}

/**
 * State chuẩn của một bảng có tìm kiếm + sắp xếp + phân trang phía server, đồng bộ lên URL
 * (tải lại trang hay gửi link vẫn giữ trang, từ khóa, sắp xếp). Đổi từ khóa, sắp xếp hay số dòng
 * mỗi trang thì về trang 1. SearchInput chỉ đưa từ khóa đã `trim` vào state khi nhấn Enter.
 *
 * @param options - pageSize/ordering mặc định, filterKeys bổ sung và paramPrefix khi có nhiều bảng.
 * @param options.pageSize - Số bản ghi trên một trang. Mặc định `DEFAULT_PAGE_SIZE`.
 * @param options.ordering - Thứ tự sắp xếp của danh sách.
 * @param options.filterKeys - Các khóa bộ lọc cần đồng bộ với URL. Mặc định `[]`.
 * @param options.paramPrefix - Tiền tố query param giúp phân biệt nhiều bảng hoặc bộ lọc trên cùng URL. Mặc định `""`.
 * @returns Bộ lọc gửi API (`filters`) và prop sẵn cho `DataTable`.
 */
export function useTableState<K extends string = never>({
  pageSize: defaultPageSize = DEFAULT_PAGE_SIZE,
  ordering: defaultOrdering,
  filterKeys = [],
  paramPrefix = "",
}: { pageSize?: number; ordering?: string; filterKeys?: readonly K[]; paramPrefix?: string } = {}) {
  const searchParams = useSearchParams();
  const defaults = { pageSize: defaultPageSize, ordering: defaultOrdering };
  const managedKeys = ["search", "page", "pageSize", "ordering", ...filterKeys];
  /**
   * Tách state của bảng hiện tại khi nhiều bảng dùng chung URL.
   *
   * @param params - Query hiện có, không bị sửa trực tiếp.
   * @returns Query mới với key đã bỏ prefix; không có prefix thì sao chép toàn bộ.
   */
  const scopedParams = (params: URLSearchParams) => {
    if (!paramPrefix) return new URLSearchParams(params);
    const scoped = new URLSearchParams();
    for (const key of managedKeys) {
      const value = params.get(paramPrefix + key);
      if (value !== null) scoped.set(key, value);
    }
    return scoped;
  };
  const currentParams = scopedParams(new URLSearchParams(searchParams.toString()));
  const state = readTableUrlState(currentParams, defaults);
  const extraFilters = Object.fromEntries(
    filterKeys.map((key) => [key, currentParams.get(key) || undefined]),
  ) as Record<K, string | undefined>;
  const keyword = state.search.trim();

  // Đọc URL mới nhất để các bộ lọc ghép qua slot không ghi đè state của nhau.
  /**
   * Ghép phần thay đổi vào URL mới nhất và dùng history để Next cập nhật useSearchParams.
   *
   * @param patch - Các field state bảng cần thay đổi.
   * @param filters - Bộ lọc riêng cần ghi hoặc bỏ, mặc định không đổi bộ lọc riêng.
   */
  const update = (
    patch: Partial<TableUrlState>,
    filters: Record<string, string | undefined> = {},
  ) => {
    const params = new URLSearchParams(window.location.search);
    const scoped = scopedParams(params);
    const next = { ...readTableUrlState(scoped, defaults), ...patch };
    for (const [key, value] of Object.entries(filters)) {
      if (value) scoped.set(key, value);
      else scoped.delete(key);
    }
    const serialized = new URLSearchParams(writeTableUrlState(next, defaults, scoped));
    if (paramPrefix)
      for (const key of managedKeys) {
        const value = serialized.get(key);
        if (value !== null) params.set(paramPrefix + key, value);
        else params.delete(paramPrefix + key);
      }
    const query = (paramPrefix ? params : serialized).toString();
    // Next đồng bộ useSearchParams cho lệnh history của ứng dụng. Truyền lại state nội bộ
    // của router khiến Next coi đây là lệnh riêng của nó và bỏ qua cập nhật các hook.
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  };

  /**
   * Đọc một bộ lọc chọn nhiều đã loại trống và trùng.
   *
   * @param key - Tên bộ lọc trong filterKeys.
   * @returns Danh sách giá trị hiện tại trên URL.
   */
  const getFilterValues = (key: K) => parseFilterValues(extraFilters[key]);

  return {
    /** Gửi thẳng vào hook query của module. */
    filters: {
      search: keyword,
      page: state.page,
      pageSize: state.pageSize,
      ordering: state.ordering,
    },
    keyword,
    extraFilters,
    /**
     * Ghi một bộ lọc riêng và quay về trang đầu.
     *
     * @param key - Tên bộ lọc trong filterKeys.
     * @param value - Giá trị trên URL, undefined để bỏ lọc.
     */
    setFilter: (key: K, value: string | undefined) => update({ page: 1 }, { [key]: value }),
    /** Giá trị của bộ lọc chọn nhiều (URL lưu dạng `a,b`). */
    getFilterValues,
    /**
     * Ghi bộ lọc chọn nhiều; mảng rỗng bỏ lọc và quay về trang đầu.
     *
     * @param key - Tên bộ lọc trong filterKeys.
     * @param values - Các giá trị được chọn, nối bằng dấu phẩy trên URL.
     */
    setFilterValues: (key: K, values: readonly string[]) =>
      update({ page: 1 }, { [key]: values.length ? values.join(",") : undefined }),
    /** Có bộ lọc riêng của module nào đang áp dụng không. */
    hasFilters: filterKeys.some((key) => Boolean(extraFilters[key])),
    /** Xóa từ khóa/bộ lọc riêng và về trang đầu, giữ pageSize cùng thứ tự sắp xếp. */
    clearFilters: () =>
      update(
        { search: "", page: 1 },
        Object.fromEntries(filterKeys.map((key) => [key, undefined])),
      ),
    search: {
      value: state.search,
      /**
       * Áp từ khóa lên URL và quay về trang đầu.
       *
       * @param value - Từ khóa đã được SearchInput chốt.
       */
      onValueChange: (value: string) => update({ search: value, page: 1 }),
    },
    ordering: state.ordering,
    /**
     * Đổi thứ tự và quay về trang đầu.
     *
     * @param ordering - Field sắp xếp hoặc undefined để dùng mặc định.
     */
    onOrderingChange: (ordering: string | undefined) => update({ ordering, page: 1 }),
    /**
     * Đổi trang hiện tại, giữ nguyên các bộ lọc.
     *
     * @param page - Số trang dương được caller kiểm giới hạn.
     */
    onPageChange: (page: number) => update({ page }),
    /**
     * Đổi số dòng mỗi trang và quay về trang đầu.
     *
     * @param pageSize - Số dòng hợp lệ do điều khiển phân trang cung cấp.
     */
    onPageSizeChange: (pageSize: number) => update({ pageSize, page: 1 }),
  };
}
