"use client";

import { useWarrantyClaim } from "../../../hooks/use-warranty-claim";

/**
 * Điều phối dữ liệu và các tương tác của giao diện yêu cầu bảo hành.
 *
 * @param id - Khóa chính bản ghi cần thao tác.
 * @returns Query chi tiết Phiếu bảo hành.
 */
export function useWarrantyClaimDetail(id: string) {
  const query = useWarrantyClaim(id);
  return { query };
}
