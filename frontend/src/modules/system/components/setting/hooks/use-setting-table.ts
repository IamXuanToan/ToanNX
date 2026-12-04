"use client";

import { useState } from "react";
import { useTableState } from "@/shares/hooks/use-table-state";

import { useSettings } from "../../../hooks/use-settings";
import type { SystemSetting } from "../../../types/setting.types";

/**
 * State và các hành động của bảng cấu hình hệ thống:
 * Tìm kiếm, lọc phân loại, phân trang, mở modal sửa giá trị.
 *
 * @returns State bảng, truy vấn cấu hình và các handler tương tác.
 */
export function useSettingTable() {
  const table = useTableState<"category">({
    ordering: "key",
    filterKeys: ["category"],
  });

  const query = useSettings({
    search: table.filters.search,
    category: table.extraFilters.category,
    ordering: table.filters.ordering,
    page: table.filters.page,
    page_size: table.filters.pageSize,
  });

  const [selectedSetting, setSelectedSetting] = useState<SystemSetting | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isReadOnly, setIsReadOnly] = useState(true);
  const allSettings = useSettings({});

  /**
   * Mở dialog giá trị: `readOnly` = Xem (không lưu được), ngược lại = Sửa.
   *
   * @param setting - Bản ghi cấu hình đang được xử lý.
   * @param readOnly - Cờ chỉ cho phép xem, không cho thay đổi dữ liệu.
   */
  const openDialog = (setting: SystemSetting, readOnly: boolean) => {
    setSelectedSetting(setting);
    setIsReadOnly(readOnly);
    setIsEditDialogOpen(true);
  };

  /**
   * Đóng hộp thoại chỉnh sửa và dọn bản ghi đang chọn.
   */
  const closeEditDialog = () => {
    setIsEditDialogOpen(false);
    setSelectedSetting(null);
  };

  return {
    query,
    table,
    categories: [...new Set((allSettings.data?.items ?? []).map((item) => item.category))].sort(),
    selectedSetting,
    isEditDialogOpen,
    isReadOnly,
    /**
     * Mở trang xem bản ghi được chọn.
     *
     * @param setting - Bản ghi cấu hình đang được xử lý.
     */
    view: (setting: SystemSetting) => openDialog(setting, true),
    /**
     * Mở trang chi tiết ở chế độ chỉnh sửa bản ghi được chọn.
     *
     * @param setting - Bản ghi cấu hình đang được xử lý.
     */
    edit: (setting: SystemSetting) => openDialog(setting, false),
    closeEditDialog,
  };
}
