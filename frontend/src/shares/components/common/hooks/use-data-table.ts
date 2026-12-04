"use client";

import { getCoreRowModel, type RowSelectionState, useReactTable } from "@tanstack/react-table";
import { useRef, useState } from "react";
import { useStoredPreference } from "@/shares/hooks/use-stored-preference";

import type { ColumnPin } from "../table-header-cell";
import type { DataTableColumn, DataTableProps } from "../data-table.types";

const EMPTY_ROWS: never[] = [];

/**
 * Dữ liệu gồm `left`, `right`, dùng trong phần xử lý tương ứng của module.
 */
type PinnedColumns = { left: string[]; right: string[] };
const NO_PINS: PinnedColumns = { left: [], right: [] };

/**
 * Kiểm giá trị là mảng chỉ chứa các chuỗi.
 *
 * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @returns `true` nếu value là mảng và mọi phần tử là chuỗi, kể cả mảng rỗng.
 */
const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");
/**
 * Kiểm cột đã được ghim theo cấu hình hiện tại.
 *
 * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @returns `true` nếu value là object khác null có left và right đều là mảng chuỗi.
 */
const isPinned = (value: unknown): value is PinnedColumns =>
  typeof value === "object" &&
  value !== null &&
  isStringArray((value as PinnedColumns).left) &&
  isStringArray((value as PinnedColumns).right);

/**
 * State nội bộ của `DataTable`: chọn dòng (TanStack Table), cột ẩn/hiện và cột ghim (nhớ theo
 * `tableId`), dòng đang chờ xác nhận xoá. Dữ liệu mới thì chỉ giữ lựa chọn của dòng còn hiển thị.
 *
 * @param props - Props của `DataTable`.
 * @param props.tableId - Mã bảng, dùng làm khoá lưu cột đang ẩn trên trình duyệt.
 * @param props.columns - Số cột hoặc cấu hình các cột của phần hiển thị.
 * @param props.rows - Các bản ghi được chọn để thao tác hàng loạt.
 * @param props.getRowId - Callback `getRowId` của caller; tham số và kiểu kết quả theo hợp đồng đã khai báo.
 * @param props.canSelectRow - Dòng không được chọn (ví dụ chính mình, bản ghi hệ thống).
 * @param props.onBulkDelete - Có bất kỳ thao tác hàng loạt nào thì hiện cột chọn dòng.
 * @param props.bulkStatus - Cấu hình thay đổi trạng thái cho các bản ghi được chọn.
 * @param props.bulkActions - Các thao tác hàng loạt bổ sung được caller cho phép.
 * @returns Bảng TanStack, dòng đã chọn, cột theo thứ tự hiển thị, state ghim và xác nhận xoá.
 */
export function useDataTable<T>({
  tableId,
  columns,
  rows,
  getRowId,
  canSelectRow,
  onBulkDelete,
  bulkStatus,
  bulkActions,
}: Pick<
  DataTableProps<T>,
  | "tableId"
  | "columns"
  | "rows"
  | "getRowId"
  | "canSelectRow"
  | "onBulkDelete"
  | "bulkStatus"
  | "bulkActions"
>) {
  const hiddenKey = `data-table:${tableId}:hidden-columns`;
  const pinnedKey = `data-table:${tableId}:pinned-columns`;
  const tableRef = useRef<HTMLTableElement>(null);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [prevRows, setPrevRows] = useState(rows);
  const [hiddenIds, updateHidden] = useStoredPreference(hiddenKey, [], isStringArray);
  const [pins, updatePins] = useStoredPreference(pinnedKey, NO_PINS, isPinned);
  const [pendingDelete, setPendingDelete] = useState<T | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Dữ liệu mới (đổi trang, tìm, sắp xếp, tải lại): chỉ giữ lựa chọn của dòng còn hiển thị,
  // để không thao tác nhầm dòng đã khuất mà refetch nền cũng không xoá mất lựa chọn.
  if (prevRows !== rows) {
    setPrevRows(rows);
    const visible = new Set((rows ?? []).map(getRowId));
    const kept = Object.fromEntries(
      Object.entries(rowSelection).filter(([id, selected]) => selected && visible.has(id)),
    );
    if (Object.keys(kept).length !== Object.keys(rowSelection).length) setRowSelection(kept);
  }

  const selectable = Boolean(onBulkDelete || bulkStatus || bulkActions?.length);

  // TanStack Table trả về handler không memo hoá; React Compiler tự bỏ qua hook này.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable<T>({
    data: rows ?? EMPTY_ROWS,
    columns: [{ id: "__row" }],
    getCoreRowModel: getCoreRowModel(),
    getRowId,
    /**
     * Quyết định bản ghi hiện tại có được phép chọn trong bảng.
     *
     * @param row - Dòng dữ liệu hiện tại của bảng.
     * @returns `true` khi bảng bật chọn và canSelectRow cho phép bản ghi, mặc định cho phép nếu callback không được cung cấp.
     */
    enableRowSelection: (row) => selectable && (canSelectRow?.(row.original) ?? true),
    state: { rowSelection },
    onRowSelectionChange: setRowSelection,
  });

  /**
   * Kiểm cột có được phép ẩn theo cấu hình bảng.
   *
   * @param column - Cấu hình hoặc đối tượng cột bảng đang được xử lý.
   * @returns Giá trị enableHiding nếu được khai báo; nếu không, `false` cho cột mobile="title" và `true` cho cột khác.
   */
  const isHideable = (column: DataTableColumn<T>) =>
    column.enableHiding ?? column.mobile !== "title";
  const shown = columns.filter((column) => !(isHideable(column) && hiddenIds.includes(column.id)));
  const byId = new Map(shown.map((column) => [column.id, column]));
  /**
   * Chọn các giá trị cần dùng từ dữ liệu nguồn theo cấu hình hiện tại.
   *
   * @param ids - Danh sách khóa chính các bản ghi được chọn.
   * @returns Các định nghĩa cột tìm thấy theo thứ tự ids, bỏ ID không có trong byId.
   */
  const pick = (ids: string[]) =>
    ids.map((id) => byId.get(id)).filter((column): column is DataTableColumn<T> => !!column);
  const leftColumns = pick([...new Set(pins.left)]).filter(
    (column) => column.enablePinning !== false,
  );
  const leftIds = new Set(leftColumns.map((column) => column.id));
  const rightColumns = pick([...new Set(pins.right)]).filter(
    (column) => column.enablePinning !== false && !leftIds.has(column.id),
  );
  const rightIds = new Set(rightColumns.map((column) => column.id));
  const pinnedIds = new Set([...leftIds, ...rightIds]);

  /**
   * Phân giải cạnh ghim của cột bảng.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @returns Vị trí ghim left hoặc right nếu ID thuộc nhóm tương ứng; giá trị không ghim khi ID không thuộc cả hai nhóm.
   */
  const pinOf = (id: string): ColumnPin =>
    leftIds.has(id) ? "left" : rightIds.has(id) ? "right" : false;

  return {
    table,
    selectable,
    selectedRows: table.getSelectedRowModel().rows.map((row) => row.original),
    /**
     * Xóa trạng thái tập phần tử đang chọn cho bảng dữ liệu.
     */
    clearSelection: () => setRowSelection({}),
    /** Cột hiển thị theo thứ tự: ghim trái → cột thường → ghim phải. */
    visibleColumns: [
      ...leftColumns,
      ...shown.filter((column) => !pinnedIds.has(column.id)),
      ...rightColumns,
    ],
    hideableColumns: columns
      .filter(isHideable)
      .map((column) => ({ id: column.id, label: column.header })),
    /**
     * Đọc trạng thái đang hiển thị của một cột bảng.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     * @returns `true` khi ID cột không nằm trong hiddenIds.
     */
    isColumnVisible: (id: string) => !hiddenIds.includes(id),
    /**
     * Cập nhật trạng thái hiển thị cột cho bảng dữ liệu.
     *
     * @param id - Khóa chính bản ghi cần thao tác.
     * @param visible - Trạng thái hiển thị mới của cột hoặc phần tử giao diện.
     */
    setColumnVisible: (id: string, visible: boolean) =>
      updateHidden(visible ? hiddenIds.filter((item) => item !== id) : [...hiddenIds, id]),
    /**
     * Đặt toàn bộ cột được phép hiển thị về trạng thái đang mở.
     */
    showAllColumns: () => updateHidden([]),
    pinOf,
    /**
     * Ghim/bỏ ghim một cột.
     *
     * @param id - Id cột.
     * @param pin - `left`, `right` hoặc `false` (bỏ ghim).
     */
    setColumnPin: (id: string, pin: ColumnPin) => {
      const next = {
        left: pins.left.filter((item) => item !== id),
        right: pins.right.filter((item) => item !== id),
      };
      if (pin === "left") next.left.push(id);
      if (pin === "right") next.right.unshift(id);
      updatePins(next);
    },
    pendingDelete,
    /**
     * Đưa bản ghi vào luồng xác nhận xóa.
     *
     * @param row - Dòng dữ liệu hiện tại của bảng.
     */
    requestDelete: (row: T) => setPendingDelete(row),
    /**
     * Kiểm điều kiện `cancelDelete` trước khi dùng giá trị hoặc cho phép thao tác bảng dữ liệu.
     *
     * @returns false khi chưa thể hủy; các nhánh hoàn tất dọn trạng thái không trả dữ liệu.
     */
    cancelDelete: () => !isDeleting && setPendingDelete(null),
    isDeleting,
    tableRef,
    /**
     * Chạy xoá dòng đang chờ xác nhận rồi đóng hộp thoại.
     *
     * @param onDelete - Callback xoá của trang.
     */
    confirmDelete: async (onDelete: (row: T) => unknown) => {
      if (!pendingDelete) return;
      setIsDeleting(true);
      try {
        await onDelete(pendingDelete);
        setPendingDelete(null);
      } finally {
        setIsDeleting(false);
      }
    },
  };
}
