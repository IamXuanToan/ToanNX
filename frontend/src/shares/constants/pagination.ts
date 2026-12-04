/** Số dòng mặc định của danh sách có phân trang khi caller không khai riêng. */
export const DEFAULT_PAGE_SIZE = 20;

/** Giới hạn pageSize đồng bộ với phân trang chuẩn của backend. */
export const MAX_PAGE_SIZE = 100;

/** Lựa chọn số dòng mỗi trang mặc định cho `DataPagination`. */
export const PAGE_SIZE_OPTIONS = [10, DEFAULT_PAGE_SIZE, 50, MAX_PAGE_SIZE];
