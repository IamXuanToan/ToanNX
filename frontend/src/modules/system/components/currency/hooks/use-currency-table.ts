"use client";

import { useRouter } from "@/i18n/navigation";
import { useTableState } from "@/shares/hooks/use-table-state";
import { withEditMode } from "@/shares/lib/edit-mode";

import { useBulkActions } from "@/shares/hooks/use-bulk-actions";
import { currencyKeys } from "../../../constants/query-keys";
import { currencyService } from "../../../services/currency.service";
import { SYSTEM_ROUTES } from "../../../constants/routes";
import { useCurrencies } from "../../../hooks/use-currencies";
import { useDeleteCurrency } from "../../../hooks/use-delete-currency";
import type { Currency } from "../../../types/currency.types";

/**
 * Ghép bộ lọc, dữ liệu, phân trang và các thao tác của bảng tiền tệ.
 *
 * @returns State bảng tiền tệ.
 */
export function useCurrencyTable() {
  const router = useRouter();
  const table = useTableState({ ordering: "position" });
  const query = useCurrencies(table.filters);
  const remove = useDeleteCurrency();
  const bulk = useBulkActions<Currency>({
    service: currencyService,
    invalidate: [currencyKeys.currencies.all],
  });
  return {
    bulkDelete: bulk.bulkDelete,
    /**
     * Cập nhật trạng thái kích hoạt của các bản ghi được chọn.
     *
     * @param rows - Các bản ghi được chọn để thao tác hàng loạt.
     * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
     * @returns Số bản ghi được cập nhật thành công trong thao tác hàng loạt.
     */
    bulkSetActive: (rows: Currency[], value: boolean) => bulk.bulkUpdate(rows, { isActive: value }),
    table,
    query,
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param row - Dòng dữ liệu hiện tại của bảng.
     */
    view: (row: Currency) => router.push(SYSTEM_ROUTES.currencyDetail(row.id)),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param row - Dòng dữ liệu hiện tại của bảng.
     */
    edit: (row: Currency) => router.push(withEditMode(SYSTEM_ROUTES.currencyDetail(row.id))),
    /**
     * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
     *
     * @param row - Dòng dữ liệu hiện tại của bảng.
     */
    remove: (row: Currency) => remove.mutateAsync(row.id),
  };
}
