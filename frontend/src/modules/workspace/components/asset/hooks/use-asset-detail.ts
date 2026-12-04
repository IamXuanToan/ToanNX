"use client";

import { useAsset } from "../../../hooks/use-asset";

/**
 * Điều phối dữ liệu và các tương tác của giao diện thiết bị.
 *
 * @param id - Khóa chính bản ghi cần thao tác.
 * @returns Query chi tiết Thiết bị.
 */
export function useAssetDetail(id: string) {
  const query = useAsset(id);
  return { query };
}
