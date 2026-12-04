"use client";

import { usePermission } from "@/modules/system/hooks/use-permission";
import type {
  InlineLookupEntry,
  InlineLookupInput,
  InlineLookupSelectProps,
} from "@/shares/components/common/inline-lookup-select.types";
import { useWorkspaceOptions } from "../../../hooks/use-workspace-options";
import { useSaveWorkspaceOption } from "../../../hooks/use-save-workspace-option";
import { useReplaceWorkspaceOption } from "../../../hooks/use-replace-workspace-option";
import { useDeleteWorkspaceOption } from "../../../hooks/use-delete-workspace-option";
import { WORKSPACE_OPTION_PERMISSIONS } from "../../../permissions/workspace-option-permission";
import type {
  WorkspaceOptionInput,
  WorkspaceOptionSelectProps,
} from "../../../types/workspace-option.types";

/**
 * Chỉ chọn danh mục theo FK đã lưu; snapshot cũ giữ ở placeholder và không tự nâng thành tham chiếu.
 *
 * @param props - Nhóm danh mục, FK/snapshot hiện tại và callback cập nhật form cha.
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
 * @returns Contract CRUD theo quyền với options từ API, giữ lựa chọn của form cha khi sửa dòng khác.
 */
export function useWorkspaceOptionSelect(
  props: WorkspaceOptionSelectProps,
): InlineLookupSelectProps {
  const canRead = usePermission(WORKSPACE_OPTION_PERMISSIONS.read);
  const canCreate = usePermission(WORKSPACE_OPTION_PERMISSIONS.create);
  const canUpdate = usePermission(WORKSPACE_OPTION_PERMISSIONS.update);
  const canDelete = usePermission(WORKSPACE_OPTION_PERMISSIONS.delete);
  const query = useWorkspaceOptions({ kind: props.kind, ordering: "sort_order,name" }, canRead);
  const save = useSaveWorkspaceOption();
  const remove = useDeleteWorkspaceOption();
  const replace = useReplaceWorkspaceOption();
  const entries = [...(query.data ?? [])];
  if (props.currentReference && !entries.some((entry) => entry.id === props.currentReference!.id))
    entries.push(props.currentReference);
  const selected = entries.find((entry) => entry.id === props.referenceId);
  const legacyOptions = props.legacyOptions ?? [];
  const options = entries.map((entry) => ({
    value: `ref:${entry.id}`,
    label: entry.name,
    disabled: !entry.isActive && entry.id !== props.referenceId,
  }));
  /**
   * Chọn UUID được API trả về.
   *
   * @param entry - Bản ghi còn hoạt động hoặc đang được tham chiếu.
   */
  const choose = (entry: InlineLookupEntry) => {
    if (entry.isActive || entry.id === props.referenceId)
      props.onSelectionChange(entry, entry.semanticCode || entry.name);
  };
  return {
    id: props.id,
    label: props.label,
    nameMaxLength: props.nameMaxLength,
    value: selected ? `ref:${selected.id}` : "",
    placeholder: props.legacyValue
      ? (legacyOptions.find((option) => option.value === props.legacyValue)?.label ??
        props.legacyValue)
      : undefined,
    options,
    selected,
    entries,
    disabled: props.disabled,
    invalid: props.invalid,
    isLoading: query.isLoading && canRead,
    loadError: query.isError,
    /** Tải lại danh mục, giữ nguyên nháp form cha và popup. */
    onRetry: () => void query.refetch(),
    can: {
      read: canRead,
      create: canCreate,
      update: canUpdate,
      delete: canDelete,
    },
    semanticOptions: legacyOptions,
    defaultSemanticCode:
      legacyOptions.length === 0
        ? ""
        : legacyOptions.some((entry) => entry.value === "OTHER")
          ? "OTHER"
          : (legacyOptions.find((option) => option.value === props.legacyValue)?.value ??
            legacyOptions[0]?.value ??
            ""),
    showManageUrl: false,
    /**
     * Chỉ nhận lựa chọn DB.
     *
     * @param value - Giá trị ref:UUID từ options.
     */
    onValueChange: (value) => {
      if (value.startsWith("ref:")) {
        const entry = entries.find((entry) => entry.id === value.slice(4));
        if (entry) choose(entry);
      }
    },
    /**
     * Ghi tên/mã ngữ nghĩa qua API, khi sửa giữ mã nghiệp vụ hiện có.
     *
     * @param input - Nháp danh mục; kind lấy từ props.
     * @param id - UUID khi sửa, bỏ trống khi thêm.
     * @returns Bản ghi đã lưu thành công trước khi chọn vào form cha.
     */
    onSave: async (input: InlineLookupInput, id?: string) => {
      const payload = id
        ? { name: input.name, isActive: input.isActive }
        : {
            name: input.name,
            isActive: input.isActive,
            kind: props.kind,
            semanticCode: input.semanticCode,
          };
      return save.mutateAsync({ id, input: payload as WorkspaceOptionInput });
    },
    replacementOptions: entries
      .filter((entry) => entry.isActive)
      .map((entry) => ({ value: entry.id, label: entry.name })),
    /**
     * Thay thế tham chiếu và xóa nguồn qua transaction API.
     *
     * @param sourceId - UUID danh mục nguồn.
     * @param replacementId - UUID danh mục đích còn hoạt động.
     */
    onReplace: async (sourceId, replacementId) => {
      await replace.mutateAsync({ id: sourceId, replacementId });
    },
    /**
     * Đồng bộ đúng FK nguồn đang chọn sau thay thế.
     *
     * @param sourceId - UUID danh mục đã thay thế.
     * @param id - UUID danh mục đích.
     */
    onReplaced: (sourceId, id) => {
      if (sourceId !== props.referenceId) return;
      const entry = entries.find((entry) => entry.id === id);
      if (entry) choose(entry);
    },
    /**
     * Xóa đúng dòng.
     *
     * @param id - UUID danh mục cần xóa.
     * @returns Promise của mutation API.
     */
    onDelete: (id) => remove.mutateAsync(id),
    /**
     * Chọn mục mới hoặc cập nhật mục đang chọn; sửa dòng khác giữ lựa chọn form cha.
     *
     * @param entry - Danh mục được API xác nhận lưu thành công.
     * @param editedId - UUID dòng sửa, bỏ trống khi tạo mới.
     */
    onSaved: (entry, editedId) => {
      if (!editedId || editedId === selected?.id) choose(entry);
    },
    /**
     * Bỏ đúng FK vừa xóa.
     *
     * @param id - UUID danh mục đã được API xác nhận xóa.
     */
    onDeleted: (id) => {
      if (id === props.referenceId || id === selected?.id) props.onSelectionChange(null, "");
    },
  };
}
