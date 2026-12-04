import type { ListParams } from "@/shares/types/api.types";

/** Đường dẫn giữa (`toannx.com/<segment>/…`). */
export type PagePath = {
  id: string;
  segment: string;
  name: string;
  description: string;
  isActive: boolean;
  position: number;
  pageCount: number;
  createdAt: string;
  updatedAt: string;
};

/**
 * Dữ liệu đầu vào dùng khi gửi thao tác đường dẫn trang tới API.
 */
export type PagePathInput = {
  segment: string;
  name: string;
  description: string;
  isActive: boolean;
  position: number;
};

/**
 * Tham số lọc, tìm kiếm hoặc phân trang của đường dẫn trang.
 */
export type PagePathFilters = ListParams & { isActive?: ("true" | "false")[] };
