"use client";

import { useState } from "react";

import type { ChoiceGroup } from "../choice-groups";

/**
 * State của `ChoiceGroups`: nhóm đang mở (mặc định mở hết, kể cả nhóm mới hiện khi đổi bộ lọc; chỉ
 * nhớ nhóm người dùng đã thu), đếm và chọn/bỏ chọn theo mục hoặc cả nhóm.
 *
 * @param params - Nhóm, giá trị và callback đổi giá trị.
 * @param params.groups - Các nhóm module hoặc lựa chọn cần hiển thị theo cấu trúc đã khai báo.
 * @param params.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param params.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @returns State mở/thu và handler chọn.
 */
export function useChoiceGroups({
  groups,
  value,
  onChange,
}: {
  groups: ChoiceGroup[];
  value: readonly string[];
  onChange?: (value: string[]) => void;
}) {
  const keys = groups.map((group) => group.key);
  const [closed, setClosed] = useState<string[]>([]);
  const openKeys = keys.filter((key) => !closed.includes(key));
  /**
   * Lấy các giá trị không bị khóa trong nhóm lựa chọn.
   *
   * @param group - Nhóm lựa chọn hiện tại, gồm các phần tử và trạng thái của nhóm.
   * @returns Các value của lựa chọn không bị disabled trong nhóm, giữ thứ tự items.
   */
  const selectableValues = (group: ChoiceGroup) =>
    group.items.filter((item) => !item.disabled).map((item) => item.value);

  return {
    openKeys,
    allOpen: openKeys.length === keys.length,
    /**
     * Cập nhật các nhóm đang mở cho `choice-groups`.
     *
     * @param next - Giá trị kế tiếp cần áp dụng vào trạng thái hiện tại.
     */
    setOpenKeys: (next: string[]) =>
      setClosed((prev) => [
        ...prev.filter((key) => !keys.includes(key)),
        ...keys.filter((key) => !next.includes(key)),
      ]),
    /**
     * Mở toàn bộ nhóm lựa chọn đang hiển thị.
     */
    expandAll: () => setClosed([]),
    /**
     * Thu gọn toàn bộ nhóm lựa chọn đang hiển thị.
     */
    collapseAll: () => setClosed(keys),
    selectableValues,
    /**
     * Đếm số phần tử được chọn trong nhóm hiện tại.
     *
     * @param group - Nhóm lựa chọn hiện tại, gồm các phần tử và trạng thái của nhóm.
     * @returns Số giá trị đang được chọn trong nhóm hiện tại.
     */
    selectedCount: (group: ChoiceGroup) =>
      group.items.filter((item) => value.includes(item.value)).length,
    /**
     * Đảo trạng thái bật/tắt của phần tử đang thao tác.
     *
     * @param item - Bản ghi hoặc lựa chọn đang được xử lý.
     * @param selected - Tập giá trị hoặc bản ghi đang được chọn.
     */
    toggle: (item: string, selected: boolean) =>
      onChange?.(selected ? [...value, item] : value.filter((v) => v !== item)),
    /**
     * Chọn hoặc bỏ các giá trị được phép trong nhóm hiện tại.
     *
     * @param group - Nhóm lựa chọn hiện tại, gồm các phần tử và trạng thái của nhóm.
     * @param selected - Tập giá trị hoặc bản ghi đang được chọn.
     */
    toggleGroup: (group: ChoiceGroup, selected: boolean) => {
      const values = selectableValues(group);
      onChange?.(
        selected
          ? [...new Set([...value, ...values])]
          : value.filter((item) => !values.includes(item)),
      );
    },
  };
}
