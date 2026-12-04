"use client";

import { InlineLookupSelect } from "@/shares/components/common/inline-lookup-select";
import type { WorkspaceOptionSelectProps } from "../../types/workspace-option.types";
import { useWorkspaceOptionSelect } from "./hooks/use-workspace-option-select";

/**
 * Ghép danh mục WorkspaceOption với common CRUD và quyền riêng của danh mục.
 *
 * @param props - Nhóm danh mục, FK/snapshot, trạng thái khóa và callback form cha.
 * @param props.id - Khóa chính bản ghi cần thao tác.
 * @param props.label - Nhãn hiển thị của trường hoặc thao tác.
 * @param props.ownerId - Khóa chính chủ sở hữu được dùng làm bộ lọc hoặc dữ liệu thao tác.
 * @param props.disabled - Cờ khóa tương tác của control.
 * @param props.invalid - Thông báo i18n khi giá trị không hợp lệ.
 * @param props.onSelectionChange - Callback cho tương tác `onSelectionChange`, do component cha cung cấp.
 * @param props.kind - Loại tài nguyên hoặc biến thể hiển thị.
 * @param props.referenceId - Khóa chính mục danh mục đang được tham chiếu.
 * @param props.legacyValue - Giá trị snapshot cũ cần giữ nhãn khi chưa có tham chiếu danh mục tương ứng.
 * @param props.currentReference - Thông tin mục danh mục đang được bản ghi hiện tại tham chiếu.
 * @param props.legacyOptions - Các lựa chọn dự phòng để vẫn hiển thị được dữ liệu cũ.
 * @param props.nameMaxLength - Số ký tự tối đa của tên mục danh mục khi tạo hoặc chỉnh sửa inline.
 * @returns Ô chọn và popup quản lý dùng chung.
 */
export function WorkspaceOptionSelect(props: WorkspaceOptionSelectProps) {
  const state = useWorkspaceOptionSelect(props);
  return <InlineLookupSelect {...state} />;
}
