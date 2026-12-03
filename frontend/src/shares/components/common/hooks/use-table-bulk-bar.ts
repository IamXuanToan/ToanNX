"use client";

import { useState } from "react";

import type { DataTableBulkAction } from "../data-table.types";

/**
 * Hook quản lý trạng thái xử lý hàng loạt, hộp thoại xác nhận và thực thi tác vụ của TableBulkBar.
 *
 * @param options - Các dòng đang chọn và callback xóa vùng chọn sau khi thao tác thành công.
 * @param options.selectedRows - - Danh sách dòng được chọn.
 * @param options.onClearSelection - - Hàm xóa vùng chọn.
 * @returns Trạng thái xác nhận xóa, action đang chờ, cờ đang xử lý và các hàm điều khiển.
 */
export function useTableBulkBar<T>({
  selectedRows,
  onClearSelection,
}: {
  selectedRows: T[];
  onClearSelection: () => void;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<DataTableBulkAction<T> | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const count = selectedRows.length;

  /**
   * Thực hiện tác vụ đã chuẩn bị trong luồng hiện tại.
   *
   * @param task - Hàm tác vụ cần chạy và theo dõi trạng thái chờ.
   */
  const run = async (task: () => unknown) => {
    setIsProcessing(true);
    try {
      await task();
      setConfirmOpen(false);
      setPendingAction(null);
      onClearSelection();
    } finally {
      setIsProcessing(false);
    }
  };

  return {
    confirmOpen,
    setConfirmOpen,
    pendingAction,
    setPendingAction,
    isProcessing,
    count,
    run,
  };
}
